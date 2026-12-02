require("dotenv").config({
  path: require("path").join(__dirname, ".env"),
});

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { PDFParse } = require("pdf-parse");
const { createWorker } = require("tesseract.js");
const { createCanvas } = require("@napi-rs/canvas");

const app = express();

app.use(cors());
app.use(express.json());


// ==================================================
// ENVIRONMENT
// ==================================================

const GEMINI_API_KEY =
  process.env.GEMINI_API_KEY?.trim();

console.log(
  GEMINI_API_KEY
    ? "Gemini API key loaded successfully."
    : "WARNING: Gemini API key is missing."
);


// ==================================================
// MONGODB CONNECTION
// ==================================================

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/medintel";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully.");
  })
  .catch((error) => {
    console.error(
      "MongoDB connection error:",
      error.message
    );
  });


// ==================================================
// USER MODEL
// ==================================================

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      default: "User",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model(
  "User",
  userSchema
);


// ==================================================
// PATIENT MODEL
// ==================================================

const patientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    age: {
      type: Number,
      required: true,
    },

    gender: {
      type: String,
      required: true,
    },

    contact: {
      type: String,
      required: true,
      trim: true,
    },

    lastVisit: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

const Patient = mongoose.model(
  "Patient",
  patientSchema
);


// ==================================================
// MEDICAL REPORT MODEL
// ==================================================

const medicalReportSchema =
  new mongoose.Schema(
    {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: false,
      },

      patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: false,
      },

      fileName: {
        type: String,
        required: true,
      },

      fileType: {
        type: String,
        required: true,
      },

      fileSize: {
        type: Number,
        required: true,
      },

      extractedText: {
        type: String,
        default: "",
      },

      analysis: {
        type: String,
        default: "",
      },
    },
    {
      timestamps: true,
    }
  );

const MedicalReport =
  mongoose.model(
    "MedicalReport",
    medicalReportSchema
  );


// ==================================================
// FILE UPLOAD
// ==================================================

const storage =
  multer.memoryStorage();

const upload = multer({
  storage: storage,

  limits: {
    fileSize:
      10 * 1024 * 1024,
  },

  fileFilter: (
    req,
    file,
    cb
  ) => {

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (
      allowedTypes.includes(
        file.mimetype
      )
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Only PDF, JPG, JPEG and PNG files are allowed."
        )
      );
    }
  },
});


// ==================================================
// HOME
// ==================================================

app.get("/", (req, res) => {

  res.json({
    success: true,
    message:
      "MedIntel AI Backend is running successfully",
  });

});


// ==================================================
// HEALTH CHECK
// ==================================================

app.get(
  "/api/health",
  (req, res) => {

    res.json({

      success: true,

      status: "OK",

      message:
        "MedIntel AI server is healthy",

      geminiConfigured:
        !!GEMINI_API_KEY,

      mongodbConnected:
        mongoose.connection
          .readyState === 1,

    });

  }
);


// ==================================================
// REGISTER
// ==================================================

app.post(
  "/api/register",
  async (req, res) => {

    try {

      const {
        name,
        email,
        password,
      } = req.body;

      if (
        !name ||
        !email ||
        !password
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Please fill all required fields.",

        });

      }

      if (
        password.length < 6
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Password must be at least 6 characters.",

        });

      }

      if (
        mongoose.connection
          .readyState !== 1
      ) {

        return res.status(503).json({

          success: false,

          message:
            "MongoDB is not connected.",

        });

      }

      const cleanName =
        name.trim();

      const cleanEmail =
        email
          .trim()
          .toLowerCase();

      const existingUser =
        await User.findOne({
          email: cleanEmail,
        });

      if (existingUser) {

        return res.status(409).json({

          success: false,

          message:
            "An account with this email already exists.",

        });

      }

      const hashedPassword =
        await bcrypt.hash(
          password,
          10
        );

      const newUser =
        await User.create({

          name:
            cleanName,

          email:
            cleanEmail,

          password:
            hashedPassword,

          role:
            "User",

        });

      return res.status(201).json({

        success: true,

        message:
          "Account created successfully.",

        user: {

          id:
            newUser._id,

          name:
            newUser.name,

          email:
            newUser.email,

          role:
            newUser.role,

        },

      });

    } catch (error) {

      console.error(
        "Registration error:",
        error
      );

      if (
        error.code === 11000
      ) {

        return res.status(409).json({

          success: false,

          message:
            "An account with this email already exists.",

        });

      }

      return res.status(500).json({

        success: false,

        message:
          "Unable to create account.",

      });

    }

  }
);


// ==================================================
// LOGIN
// ==================================================

app.post(
  "/api/login",
  async (req, res) => {

    try {

      const {
        email,
        password,
      } = req.body;

      if (
        !email ||
        !password
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Please enter email and password.",

        });

      }

      if (
        mongoose.connection
          .readyState !== 1
      ) {

        return res.status(503).json({

          success: false,

          message:
            "MongoDB is not connected.",

        });

      }

      const cleanEmail =
        email
          .trim()
          .toLowerCase();

      const user =
        await User.findOne({
          email: cleanEmail,
        });

      if (!user) {

        return res.status(401).json({

          success: false,

          message:
            "Invalid email or password.",

        });

      }

      const passwordMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!passwordMatch) {

        return res.status(401).json({

          success: false,

          message:
            "Invalid email or password.",

        });

      }

      return res.json({

        success: true,

        message:
          "Login successful.",

        user: {

          id:
            user._id,

          name:
            user.name,

          email:
            user.email,

          role:
            user.role,

        },

      });

    } catch (error) {

      console.error(
        "Login error:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Unable to login.",

      });

    }

  }
);


// ==================================================
// BETTER DISEASE PREDICTION
// ==================================================

app.post(
  "/api/predict",
  (req, res) => {

    try {

      const { symptoms } =
        req.body;

      if (
        !symptoms ||
        symptoms.trim() === ""
      ) {

        return res.status(400).json({
          success: false,
          message:
            "Please enter patient symptoms.",
        });

      }

      const text =
        symptoms.toLowerCase();

      const symptomList =
        text
          .split(/,|and|\n/)
          .map(
            (item) =>
              item.trim()
          )
          .filter(Boolean);


      // ==================================================
      // EMERGENCY SYMPTOMS
      // ==================================================

      const emergencySymptoms = [
        "chest pain",
        "severe breathing difficulty",
        "difficulty breathing",
        "shortness of breath",
        "loss of consciousness",
        "unconscious",
        "severe bleeding",
      ];

      const emergencyFound =
        emergencySymptoms.filter(
          (symptom) =>
            text.includes(symptom)
        );


      if (
        emergencyFound.length > 0
      ) {

        return res.json({

          success: true,

          result:
            "The entered symptoms may require urgent medical evaluation. Please seek professional medical care promptly.",

          pattern:
            "Urgent medical evaluation",

          riskLevel:
            "High",

          matchedSymptoms:
            emergencyFound,

          confidence:
            100,

        });

      }


      // ==================================================
      // SYMPTOM PATTERNS
      // ==================================================

      const patterns = [

        {
          name:
            "Respiratory illness pattern",

          symptoms: [
            "fever",
            "cough",
            "cold",
            "sore throat",
            "runny nose",
            "congestion",
            "fatigue",
          ],

          minimum:
            2,

          risk:
            "Moderate",

        },

        {
          name:
            "Viral illness pattern",

          symptoms: [
            "fever",
            "headache",
            "body pain",
            "fatigue",
            "weakness",
            "chills",
          ],

          minimum:
            3,

          risk:
            "Moderate",

        },

        {
          name:
            "Gastrointestinal illness pattern",

          symptoms: [
            "stomach pain",
            "abdominal pain",
            "diarrhea",
            "loose motion",
            "vomiting",
            "nausea",
          ],

          minimum:
            2,

          risk:
            "Moderate",

        },

        {
          name:
            "Headache-related pattern",

          symptoms: [
            "headache",
            "nausea",
            "dizziness",
            "sensitivity to light",
            "vomiting",
          ],

          minimum:
            2,

          risk:
            "Low",

        },

        {
          name:
            "Dehydration-related pattern",

          symptoms: [
            "dizziness",
            "weakness",
            "dry mouth",
            "thirst",
            "fatigue",
          ],

          minimum:
            2,

          risk:
            "Moderate",

        },

      ];


      // ==================================================
      // FIND BEST MATCH
      // ==================================================

      let bestPattern =
        null;

      let bestMatches =
        [];


      patterns.forEach(
        (pattern) => {

          const matches =
            pattern.symptoms.filter(
              (symptom) =>
                text.includes(
                  symptom
                )
            );

          if (
            matches.length >=
              pattern.minimum &&
            matches.length >
              bestMatches.length
          ) {

            bestPattern =
              pattern;

            bestMatches =
              matches;

          }

        }
      );


      // ==================================================
      // NO SPECIFIC PATTERN
      // ==================================================

      if (!bestPattern) {

        return res.json({

          success: true,

          result:
            "No specific symptom pattern was identified. Further clinical evaluation is recommended.",

          pattern:
            "No specific pattern identified",

          riskLevel:
            "Unknown",

          matchedSymptoms:
            symptomList,

          confidence:
            0,

        });

      }


      // ==================================================
      // PATTERN MATCH CONFIDENCE
      // ==================================================

      const confidence =
        Math.min(
          Math.round(
            (
              bestMatches.length /
              bestPattern.symptoms.length
            ) * 100
          ),
          100
        );


      // ==================================================
      // FINAL RESULT
      // ==================================================

      let recommendation =
        "Further clinical evaluation is recommended.";

      if (
        bestPattern.risk ===
        "Moderate"
      ) {

        recommendation =
          "Monitor the symptoms and consult a healthcare professional for proper evaluation.";

      }

      if (
        bestPattern.risk ===
        "Low"
      ) {

        recommendation =
          "If symptoms persist or become severe, consult a healthcare professional.";

      }


      return res.json({

        success: true,

        result:
          `The entered symptoms show a ${bestPattern.name}. ${recommendation}`,

        pattern:
          bestPattern.name,

        riskLevel:
          bestPattern.risk,

        matchedSymptoms:
          bestMatches,

        confidence:
          confidence,

        disclaimer:
          "This is a symptom-pattern assessment and not a medical diagnosis.",

      });


    } catch (error) {

      console.error(
        "Prediction error:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Unable to process symptoms.",

      });

    }

  }
);
// ==================================================
// SCANNED PDF OCR
// ==================================================

async function performScannedPDFOCR(pdfBuffer) {

  let worker = null;

  try {

    console.log(
      "Starting scanned PDF OCR..."
    );

    const pdfjsLib =
      await import(
        "pdfjs-dist/legacy/build/pdf.mjs"
      );

    const standardFontDataPath = require("path").join(
  __dirname,
  "node_modules",
  "pdfjs-dist",
  "standard_fonts"
);

const standardFontDataUrl =
  standardFontDataPath.replace(/\\/g,"/") + "/";

const loadingTask = pdfjsLib.getDocument({
  data: new Uint8Array(pdfBuffer),
  standardFontDataUrl: standardFontDataUrl,
});

    const pdf =
      await loadingTask.promise;

    console.log(
      `PDF pages found: ${pdf.numPages}`
    );

    worker =
      await createWorker("eng");

    let finalText = "";

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {

      console.log(
        `OCR processing page ${pageNumber}/${pdf.numPages}...`
      );

      const page =
        await pdf.getPage(
          pageNumber
        );

      const viewport =
        page.getViewport({
          scale: 2,
        });

      const canvas =
        createCanvas(
          Math.ceil(
            viewport.width
          ),
          Math.ceil(
            viewport.height
          )
        );

      const context =
        canvas.getContext("2d");

      await page.render({
        canvasContext:
          context,
        viewport:
          viewport,
      }).promise;

      const imageBuffer =
        canvas.toBuffer(
          "image/png"
        );

      const ocrResult =
        await worker.recognize(
          imageBuffer
        );

      const pageText =
        ocrResult?.data?.text?.trim() ||
        "";

      finalText +=
        `\n\n--- PAGE ${pageNumber} ---\n\n${pageText}`;
    }

    await pdf.destroy();

    console.log(
      "Scanned PDF OCR completed."
    );

    return finalText.trim();

  } catch (error) {

    console.error(
      "Scanned PDF OCR error:",
      error
    );

    return "";

  } finally {

    if (worker) {
      await worker.terminate();
    }

  }
}


// ==================================================
// MEDICAL REPORT ANALYSIS
// ==================================================

app.post(
  "/api/analyze-report",
  upload.single("report"),

  async (req, res) => {

    try {

      if (!GEMINI_API_KEY) {

        return res.status(500).json({

          success: false,

          message:
            "Gemini API key is missing. Please check backend/.env",

        });

      }


      if (!req.file) {

        return res.status(400).json({

          success: false,

          message:
            "Please upload a medical report first.",

        });

      }


      const fileName =
        req.file.originalname;

      const fileType =
        req.file.mimetype;

      const fileSize =
        req.file.size;

      const userId =
        req.body.userId || null;

      const patientId =
        req.body.patientId || null;


      let extractedText = "";


      // ==================================================
      // PDF + OCR
      // ==================================================

      if (
        fileType === "application/pdf"
      ) {

        try {

          const parser =
            new PDFParse({
              data: req.file.buffer,
            });

          const result =
            await parser.getText();

          extractedText =
            result.text || "";

          await parser.destroy();


          if (
            extractedText.trim().length < 50
          ) {

            console.log(
              "Very little text found. Starting OCR..."
            );

            extractedText =
              await performScannedPDFOCR(
                req.file.buffer
              );

          }


          console.log(
            "Extracted text length:",
            extractedText.length
          );


          if (
            !extractedText.trim()
          ) {

            return res.json({

              success: true,

              file: {
                name: fileName,
                type: fileType,
                size: fileSize,
              },

              result:
                "The report was uploaded successfully, but no readable text could be extracted.",

              analysis:
                "No readable text was available for AI analysis.",

              extractedText: "",

              insights: [
                "Report upload completed successfully.",
                "No readable text was detected.",
                "The scanned report may have very low image quality.",
              ],

              disclaimer:
                "This result is for educational and decision-support purposes only and is not a medical diagnosis.",

            });

          }

        } catch (pdfError) {

          console.error(
            "PDF extraction/OCR error:",
            pdfError
          );

          return res.status(500).json({

            success: false,

            message:
              "Unable to extract text from the PDF.",

          });

        }

      }


      // ==================================================
      // IMAGE REPORT
      // ==================================================

      else if (

        fileType ===
          "image/jpeg" ||

        fileType ===
          "image/png"

      ) {

        try {

          const base64Image =
            req.file.buffer.toString(
              "base64"
            );


          const imagePrompt = `

You are MedIntel AI, a healthcare
decision-support assistant.

Carefully read the uploaded medical
report image.

IMPORTANT RULES:

1. Extract only information visible
   in the image.

2. Do not invent information.

3. Do not provide a definitive diagnosis.

4. Do not prescribe medicines or dosages.

5. Explain abnormal findings simply.

6. Mention possible risk indicators,
   not confirmed diseases.

7. Only use information present
   in the report.

Use this structure:

SUMMARY:

PATIENT_INFORMATION:

EXTRACTED_TEXT:

KEY_FINDINGS:

HEALTH_PARAMETERS:

POSSIBLE_RISK_INDICATORS:

RECOMMENDATIONS:

MEDICAL DISCLAIMER:

`;


          const response =
            await fetch(

              "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent",

              {

                method:
                  "POST",

                headers: {

                  "Content-Type":
                    "application/json",

                  "x-goog-api-key":
                    GEMINI_API_KEY,

                },

                body:
                  JSON.stringify({

                    contents: [

                      {

                        parts: [

                          {

                            text:
                              imagePrompt,

                          },

                          {

                            inlineData: {

                              mimeType:
                                fileType,

                              data:
                                base64Image,

                            },

                          },

                        ],

                      },

                    ],

                  }),

              }

            );


          const data =
            await response.json();


          if (!response.ok) {

            return res.status(
              response.status
            ).json({

              success: false,

              message:
                data?.error?.message ||
                "Unable to analyze image.",

            });

          }


          const aiAnalysis =
            data?.candidates?.[0]
              ?.content?.parts?.[0]
              ?.text;


          if (!aiAnalysis) {

            return res.status(500).json({

              success: false,

              message:
                "Gemini returned an empty analysis.",

            });

          }


          let savedReport =
            null;


          try {

            let validUserId =
              null;

            if (
              userId &&
              mongoose.Types.ObjectId.isValid(
                userId
              )
            ) {

              validUserId =
                userId;

            }


            let validPatientId =
              null;

            if (
              patientId &&
              mongoose.Types.ObjectId.isValid(
                patientId
              )
            ) {

              validPatientId =
                patientId;

            }


            savedReport =
              await MedicalReport.create({

                userId:
                  validUserId,

                patientId:
                  validPatientId,

                fileName:
                  fileName,

                fileType:
                  fileType,

                fileSize:
                  fileSize,

                extractedText:
                  aiAnalysis.substring(
                    0,
                    5000
                  ),

                analysis:
                  aiAnalysis,

              });


          } catch (dbError) {

            console.error(
              "Image report save error:",
              dbError.message
            );

          }


          return res.json({

            success: true,

            file: {

              name:
                fileName,

              type:
                fileType,

              size:
                fileSize,

            },

            result:
              aiAnalysis,

            analysis:
              aiAnalysis,

            extractedText:
              aiAnalysis.substring(
                0,
                5000
              ),

            reportId:
              savedReport?._id ||
              null,

            disclaimer:
              "This AI-assisted analysis is for educational and decision-support purposes only. It is not a medical diagnosis and should not replace advice from a qualified healthcare professional.",

          });


        } catch (imageError) {

          console.error(
            "Image analysis error:",
            imageError
          );

          return res.status(500).json({

            success: false,

            message:
              "Unable to process the medical report image.",

          });

        }

      }


      // ==================================================
      // EMPTY REPORT
      // ==================================================

      if (
        !extractedText.trim()
      ) {

        return res.json({

          success: true,

          file: {

            name:
              fileName,

            type:
              fileType,

            size:
              fileSize,

          },

          result:
            "The report was uploaded successfully, but no readable text could be extracted.",

          analysis:
            "No readable report text was available for AI analysis.",

          extractedText:
            "",

          insights: [

            "Report upload completed successfully.",

            "No readable text was detected.",

            "OCR may be required.",

          ],

          disclaimer:
            "This result is for educational and decision-support purposes only and is not a medical diagnosis.",

        });

      }


      // ==================================================
      // GEMINI PDF ANALYSIS
      // ==================================================

      const reportText =
        extractedText.substring(
          0,
          12000
        );


      const prompt = `

You are MedIntel AI, a healthcare
decision-support assistant.

Analyze the following medical report.

IMPORTANT RULES:

1. Do not provide a definitive medical diagnosis.
2. Do not prescribe medicines or dosages.
3. Do not invent information.
4. Only use information present in the report.
5. Explain abnormal findings clearly.
6. Mention possible risk indicators.
7. Keep the explanation simple.

Use this structure:

SUMMARY:

PATIENT_INFORMATION:

KEY_FINDINGS:

HEALTH_PARAMETERS:

POSSIBLE_RISK_INDICATORS:

RECOMMENDATIONS:

MEDICAL DISCLAIMER:

MEDICAL REPORT:

${reportText}

`;


      const response =
        await fetch(

          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent",

          {

            method:
              "POST",

            headers: {

              "Content-Type":
                "application/json",

              "x-goog-api-key":
                GEMINI_API_KEY,

            },

            body:
              JSON.stringify({

                contents: [

                  {

                    parts: [

                      {

                        text:
                          prompt,

                      },

                    ],

                  },

                ],

              }),

          }

        );


      const data =
        await response.json();


      if (!response.ok) {

        return res.status(
          response.status
        ).json({

          success: false,

          message:
            data?.error?.message ||
            "Gemini API request failed.",

        });

      }


      const aiAnalysis =
        data?.candidates?.[0]
          ?.content?.parts?.[0]
          ?.text;


      if (!aiAnalysis) {

        return res.status(500).json({

          success: false,

          message:
            "Gemini returned an empty analysis.",

        });

      }


      // ==================================================
      // SAVE PDF REPORT
      // ==================================================

      let savedReport =
        null;


      try {

        let validUserId =
          null;

        if (
          userId &&
          mongoose.Types.ObjectId.isValid(
            userId
          )
        ) {

          validUserId =
            userId;

        }


        let validPatientId =
          null;

        if (
          patientId &&
          mongoose.Types.ObjectId.isValid(
            patientId
          )
        ) {

          validPatientId =
            patientId;

        }


        savedReport =
          await MedicalReport.create({

            userId:
              validUserId,

            patientId:
              validPatientId,

            fileName:
              fileName,

            fileType:
              fileType,

            fileSize:
              fileSize,

            extractedText:
              extractedText.substring(
                0,
                5000
              ),

            analysis:
              aiAnalysis,

          });


      } catch (dbError) {

        console.error(
          "Report save error:",
          dbError.message
        );

      }


      return res.json({

        success: true,

        file: {

          name:
            fileName,

          type:
            fileType,

          size:
            fileSize,

        },

        result:
          aiAnalysis,

        analysis:
          aiAnalysis,

        extractedText:
          extractedText.substring(
            0,
            5000
          ),

        reportId:
          savedReport?._id ||
          null,

        disclaimer:
          "This AI-assisted analysis is for educational and decision-support purposes only. It is not a medical diagnosis and should not replace advice from a qualified healthcare professional.",

      });


    } catch (error) {

      console.error(
        "Report analysis error:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          error.message ||
          "An error occurred while analyzing the medical report.",

      });

    }

  }
);
// ==================================================
// GET ALL REPORTS
// ==================================================

app.get(
  "/api/reports/all",
  async (req, res) => {

    try {

      const reports =
        await MedicalReport
          .find()
          .populate(
            "patientId",
            "name age gender contact"
          )
          .sort({
            createdAt: -1,
          });

      res.json({

        success: true,

        reports:

          reports,

      });

    } catch (error) {

      console.error(
        "Get all reports error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to fetch reports.",

      });

    }

  }
);


// ==================================================
// GET REPORTS BY USER
// ==================================================

app.get(
  "/api/reports/:userId",
  async (req, res) => {

    try {

      const {
        userId,
      } = req.params;


      if (
        !mongoose.Types.ObjectId.isValid(
          userId
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid user ID.",

        });

      }


      const reports =
        await MedicalReport
          .find({
            userId:
              userId,
          })
          .populate(
            "patientId",
            "name age gender contact"
          )
          .sort({
            createdAt: -1,
          });


      res.json({

        success: true,

        reports:
          reports,

      });


    } catch (error) {

      console.error(
        "Get user reports error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to fetch user reports.",

      });

    }

  }
);


// ==================================================
// VIEW SINGLE REPORT
// ==================================================

app.get(
  "/api/reports/view/:reportId",
  async (req, res) => {

    try {

      const {
        reportId,
      } = req.params;


      if (
        !mongoose.Types.ObjectId.isValid(
          reportId
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid report ID.",

        });

      }


      const report =
        await MedicalReport
          .findById(
            reportId
          )
          .populate(
            "patientId",
            "name age gender contact"
          );


      if (!report) {

        return res.status(404).json({

          success: false,

          message:
            "Report not found.",

        });

      }


      res.json({

        success: true,

        report:
          report,

      });


    } catch (error) {

      console.error(
        "View report error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to view report.",

      });

    }

  }
);


// ==================================================
// DELETE REPORT
// ==================================================

app.delete(
  "/api/reports/:reportId",
  async (req, res) => {

    try {

      const {
        reportId,
      } = req.params;


      if (
        !mongoose.Types.ObjectId.isValid(
          reportId
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid report ID.",

        });

      }


      const deletedReport =
        await MedicalReport.findByIdAndDelete(
          reportId
        );


      if (!deletedReport) {

        return res.status(404).json({

          success: false,

          message:
            "Report not found.",

        });

      }


      res.json({

        success: true,

        message:
          "Report deleted successfully.",

      });


    } catch (error) {

      console.error(
        "Delete report error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to delete report.",

      });

    }

  }
);


// ==================================================
// GET ALL PATIENTS
// ==================================================

app.get(
  "/api/patients",
  async (req, res) => {

    try {

      const patients =
        await Patient
          .find()
          .sort({
            createdAt: -1,
          });


      res.json({

        success: true,

        patients:
          patients,

      });


    } catch (error) {

      console.error(
        "Get patients error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to fetch patients.",

      });

    }

  }
);


// ==================================================
// ADD PATIENT
// ==================================================

app.post(
  "/api/patients",
  async (req, res) => {

    try {

      const {
        name,
        age,
        gender,
        contact,
        lastVisit,
        status,
      } = req.body;


      if (
        !name ||
        age === undefined ||
        !gender ||
        !contact
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Name, age, gender and contact are required.",

        });

      }


      const patient =
        await Patient.create({

          name:
            name.trim(),

          age:
            Number(age),

          gender:
            gender,

          contact:
            contact,

          lastVisit:
            lastVisit || "",

          status:
            status ||
            "Active",

        });


      res.status(201).json({

        success: true,

        message:
          "Patient added successfully.",

        patient:
          patient,

      });


    } catch (error) {

      console.error(
        "Add patient error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to add patient.",

      });

    }

  }
);


// ==================================================
// UPDATE PATIENT
// ==================================================

app.put(
  "/api/patients/:id",
  async (req, res) => {

    try {

      const {
        id,
      } = req.params;


      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid patient ID.",

        });

      }


      const {
        name,
        age,
        gender,
        contact,
        lastVisit,
        status,
      } = req.body;


      const updatedPatient =
        await Patient.findByIdAndUpdate(

          id,

          {

            name:
              name?.trim(),

            age:
              age !== undefined
                ? Number(age)
                : undefined,

            gender:
              gender,

            contact:
              contact,

            lastVisit:
              lastVisit || "",

            status:
              status || "Active",

          },

          {
            new: true,

            runValidators: true,
          }

        );


      if (!updatedPatient) {

        return res.status(404).json({

          success: false,

          message:
            "Patient not found.",

        });

      }


      res.json({

        success: true,

        message:
          "Patient updated successfully.",

        patient:
          updatedPatient,

      });


    } catch (error) {

      console.error(
        "Update patient error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to update patient.",

      });

    }

  }
);


// ==================================================
// DELETE PATIENT
// ==================================================

app.delete(
  "/api/patients/:id",
  async (req, res) => {

    try {

      const {
        id,
      } = req.params;


      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid patient ID.",

        });

      }


      const deletedPatient =
        await Patient.findByIdAndDelete(
          id
        );


      if (!deletedPatient) {

        return res.status(404).json({

          success: false,

          message:
            "Patient not found.",

        });

      }


      // Delete reports associated
      // with this patient also

      await MedicalReport.deleteMany({

        patientId:
          id,

      });


      res.json({

        success: true,

        message:
          "Patient deleted successfully.",

      });


    } catch (error) {

      console.error(
        "Delete patient error:",
        error
      );

      res.status(500).json({

        success: false,

        message:
          "Unable to delete patient.",

      });

    }

  }
);


// ==================================================
// MULTER ERROR HANDLER
// ==================================================

app.use(
  (error, req, res, next) => {

    if (
      error instanceof multer.MulterError
    ) {

      return res.status(400).json({

        success: false,

        message:
          error.message,

      });

    }


    if (error) {

      console.error(
        "Server error:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          error.message ||
          "Internal server error.",

      });

    }


    next();

  }
);


// ==================================================
// START SERVER
// ==================================================

const PORT =
  process.env.PORT || 5000;


app.listen(
  PORT,
  () => {

    console.log(
      `MedIntel AI backend running on port ${PORT}`
    );

  }
);