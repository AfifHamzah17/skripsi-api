const generateResponse = (statusCode, message, data = null) => {
  return {
    statusCode,
    message,
    ...(data && { data }),
  };
};

const errorHandler = (error) => {
  console.error(error.message || "Unknown Error");
  return { message: "Internal Server Error", error: error.message };
};

const success = (res, statusCode, data) => {
  res.status(statusCode).json({
    error: false,
    ...data
  });
};

const error = (res, statusCode, message) => {
  res.status(statusCode).json({
    error: true,
    message
  });
};

module.exports = { generateResponse, errorHandler, success, error };