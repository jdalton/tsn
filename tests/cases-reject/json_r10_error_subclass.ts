// expect-error: error[TSN2033]: converting an Error subclass (HttpError) to JSON is not supported yet
class HttpError extends Error {
  status = 404;
}
console.log(JSON.stringify(new HttpError("missing")));
