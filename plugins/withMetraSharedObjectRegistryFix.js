// Backport of expo/expo#50939 to expo-modules-core 3.0.x (SDK 54).
//
// SharedObjectRegistry.toNativeObject read its HashMap without the lock that
// add() and delete() take on other threads. During a concurrent resize the
// read can miss a live object. On Android this stopped METRA at startup with
// "Call to function 'NativeDatabase.prepareAsync' has been rejected ...
// Cannot convert provided JavaScriptObject to the SharedObject, because it
// doesn't contain valid id" (CI runs #102 and #104), and can crash natively.
// The upstream fix only wraps both reads in synchronized(this). It is applied
// to the module source in node_modules at prebuild, before Gradle compiles it.
const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const RELATIVE = path.join('android', 'src', 'main', 'java', 'expo', 'modules', 'kotlin', 'sharedobjects', 'SharedObjectRegistry.kt');

const PATCHES = [
  {
    before: '    val native = pairs[id.ensureWasNotRelease()]?.first\n    return native ?: throw InvalidSharedObjectIdException()',
    after: '    val native = synchronized(this) {\n      pairs[id.ensureWasNotRelease()]?.first\n    }\n    return native ?: throw InvalidSharedObjectIdException()',
  },
  {
    before: '    val id = SharedObjectId(js.getProperty(sharedObjectIdPropertyName).getInt())\n    return pairs[id]?.first',
    after: '    val id = SharedObjectId(js.getProperty(sharedObjectIdPropertyName).getInt())\n    return synchronized(this) {\n      pairs[id]?.first\n    }',
  },
];

function patchRegistrySource(source) {
  let out = source.replace(/\r\n/g, '\n');
  for (const { before, after } of PATCHES) {
    if (out.includes(after)) continue;
    if (!out.includes(before)) {
      throw new Error('withMetraSharedObjectRegistryFix: SharedObjectRegistry.kt has an unknown shape; check expo-modules-core before building.');
    }
    out = out.replace(before, after);
  }
  return out;
}

function registryPath(projectRoot) {
  const pkg = require.resolve('expo-modules-core/package.json', { paths: [projectRoot] });
  return path.join(path.dirname(pkg), RELATIVE);
}

function withMetraSharedObjectRegistryFix(config) {
  return withDangerousMod(config, ['android', async (cfg) => {
    const file = registryPath(cfg.modRequest.projectRoot);
    const source = fs.readFileSync(file, 'utf8');
    const patched = patchRegistrySource(source);
    if (patched !== source.replace(/\r\n/g, '\n')) fs.writeFileSync(file, patched, 'utf8');
    return cfg;
  }]);
}

module.exports = withMetraSharedObjectRegistryFix;
module.exports.patchRegistrySource = patchRegistrySource;
module.exports.registryPath = registryPath;
module.exports.PATCHES = PATCHES;
