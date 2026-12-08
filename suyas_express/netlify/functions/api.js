require("dotenv").config();
exports.handler = require("serverless-http")(require("../../app"));
