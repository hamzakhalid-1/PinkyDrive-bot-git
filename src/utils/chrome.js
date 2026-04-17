const fs = require('fs');

function resolveChromeExecutablePath(configuredPath) {
    const chromeCandidates = [
        configuredPath,
        '/usr/bin/google-chrome-stable',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium'
    ].filter(Boolean);

    return chromeCandidates.find(candidate => fs.existsSync(candidate));
}

module.exports = {
    resolveChromeExecutablePath
};
