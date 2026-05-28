export function errorHandler(err, _req, res, _next) {
  const statusCode = Number(err?.statusCode ?? err?.status ?? 500);
  const message = err?.message ?? 'Internal Server Error';

  if (statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal Server Error' : 'Request Error',
    message,
    ...(err?.details ? { details: err.details } : {}),
  });
}

