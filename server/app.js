const mongoose = require('mongoose');
const cookieParser = require("cookie-parser");
const express = require('express');
const app = express();
app.use(cookieParser());
require('dotenv').config()
const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
const cors = require("cors");
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));
const port = process.env.PORT;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

MongooseConnect = require('./config/dbConfig');
IndexRouter = require('./router/index');



app.use('/api', IndexRouter);

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
