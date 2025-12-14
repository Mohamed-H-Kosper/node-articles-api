const express = require("express");
const app = express();
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Middleware
app.use(express.json());
// for image use multer
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

// MongoDB Connection
mongoose
  .connect(
    "mongodb+srv://Kosper2026:moKosper2003%232026@articles.sifo3fk.mongodb.net/Articles-Project"
  )
  .then(() => console.log("connected mongoDB Successful"))
  .catch((error) => console.log("error with connecting with the DB", error));
  
// Import Article Schema
const Article = require("./models/Article");

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed!"), false);
  },
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});

//1- Create new Article
app.post("/articles", upload.single("image"), async (req, res) => {
  try {
    let imageUrl = null;
    // 1- لو رفع صورة من الجهاز
    if (req.file) {
      imageUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
    }
    // 2- لو العميل بعث رابط صورة
    else if (req.body.imageUrl) {
      imageUrl = req.body.imageUrl;
    }
    const newArticle = new Article({
      title: req.body.articleTitle,
      body: req.body.articleBody,
      image: imageUrl,
    });

    await newArticle.save();
    res.status(201).json(newArticle);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error saving article" });
  }
});


// 2-  Get all Articles
app.get("/articles", async (req, res) => {
  try {
    const articles = await Article.find();
    res.json(articles);
    res.render("articles.ejs",{
        allArticles:articles
    })
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error getting articles" });
  }
});

// 3- Get Article by ID
app.get("/articles/:articleId", async (req, res) => {
  try {
    const article = await Article.findById(req.params.articleId);
    if (!article)
      return res.status(404).json({ message: "Article not found" });
    res.json(article);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error getting article" });
  }
});

// 4- Delete all Articles
app.delete("/articles", async (req, res) => {
  try {
    const result = await Article.deleteMany({});
    res.json(result);
  } catch (error) {
    console.log(error);
    res.status(500).json(error);
  }
});

// 5- Delete Article by ID
app.delete("/articles/:articleId", async (req, res) => {
  try {
    const article = await Article.findById(req.params.articleId);
    if (!article)
      return res.status(404).json({ message: "Article not found" });

    // Delete image from uploads
    if (article.image) {
      const oldImagePath = `uploads/${article.image.split("/").pop()}`;
      fs.unlink(oldImagePath, (err) => {
        if (err) console.log("Error deleting old image:", err);
      });
    }

    await Article.findByIdAndDelete(req.params.articleId);
    res.json({ message: "Article deleted successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json(error);
  }
});

// 6- Update Article by ID and Image update
app.put("/articles/:articleId", upload.single("image"), async (req, res) => {
  try {
    const article = await Article.findById(req.params.articleId);
    if (!article)
      return res.status(404).json({ message: "Article not found" });

    const updateData = {
      title: req.body.articleTitle,
      body: req.body.articleBody,
    };

    let newImageUrl = null;
    // 1- لو رفع صورة جديدة من الجهاز → حذف القديمة
    if (req.file) {
      if (article.image && !article.image.startsWith("http")) {
        const oldImagePath = `uploads/${article.image.split("/").pop()}`;
        fs.unlink(oldImagePath, (err) => {
          if (err) console.log("Error deleting old image:", err);
        });
      }
      newImageUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
    }
    // 2- لو العميل بعث رابط صورة جديد
    else if (req.body.imageUrl) {
      if (article.image && !article.image.startsWith("http")) {
        const oldImagePath = `uploads/${article.image.split("/").pop()}`;
        fs.unlink(oldImagePath, (err) => {
          if (err) console.log("Error deleting old image:", err);
        });
      }
      newImageUrl = req.body.imageUrl;
    }
    if (newImageUrl) updateData.image = newImageUrl;
    const updatedArticle = await Article.findByIdAndUpdate(
      req.params.articleId,
      updateData,
      { new: true }
    );

    res.json(updatedArticle);
  } catch (error) {
    console.log(error);
    res.status(500).json(error);
  }
});


app.listen(3000, () => {
  console.log("Server successfully running on port 3000");
});
