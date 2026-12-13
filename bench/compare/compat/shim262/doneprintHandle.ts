// TypeScript port of test262's harness/doneprintHandle.js, prepended to tests with the "async" flag.
// print() is console.log under Node.
function $DONE(error?: any): void {
  if (error) {
    if (typeof error === 'object' && error !== null && 'name' in error) {
      console.log('Test262:AsyncTestFailure:' + error.name + ': ' + error.message);
    } else {
      console.log('Test262:AsyncTestFailure:Test262Error: ' + String(error));
    }
  } else {
    console.log('Test262:AsyncTestComplete');
  }
}
