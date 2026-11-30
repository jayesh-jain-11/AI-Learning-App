const errorHandler = (err, req, res, next) => {
  let statuscode = err.statuscode || 500;
  let message = err.message || "Server Error";

  //Mongoose bad ObjectID
  if (err.name === "CastError") {
    message = "Resource not Found";
    statuscode = 404;
  }

  //Mongoose Duplicate Key
  if (err.code === 11000) {
    const field = Object.keys(err.keyvalue)[0];
    message = `${field} already exists`;
    statuscode = 400;
  }

  //Mongoose Validation error
  if (err.name === "ValidationError") {
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
    statuscode = 400;
  }

  //Multer File size error
  if (err.code === "LIMIT_FILE_SIZE") {
    message = " File size exceeds the maximum limit of 10 MB";
    statuscode = 400;
  }

  //JWT errors
  if (err.name === "JsonWebTokenError") {
    message = "Invalid token";
    statuscode = 401;
  }

  if (err.name === "TokenExpiredError") {
    message = "Token Expired";
    statuscode = 401;
  }

  console.error("Error:", {
    message: err.message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });

  res.status(statuscode).json({
    success: false,
    error: message,
    statuscode,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

export default errorHandler;
