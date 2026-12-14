const loader = require;
loader.extensionProbe = () => 1;
console.log(typeof require.extensionProbe);
delete loader.extensionProbe;
console.log(typeof require.extensionProbe);
