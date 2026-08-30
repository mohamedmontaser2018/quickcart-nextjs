const { HttpError } = require('./auth');

function withErrorHandling(handler) {
  return async function wrapped(request, context) {
    try {
      return await handler(request, context);
    } catch (err) {
      if (err instanceof HttpError) {
        return Response.json({ error: err.message }, { status: err.statusCode });
      }
      console.error(err);
      return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}

module.exports = { withErrorHandling };
