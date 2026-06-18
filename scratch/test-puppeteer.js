async function testLaunch(options) {
  console.log('Testing launch with options:', JSON.stringify(options, null, 2));
  try {
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch(options);
    console.log('Success! Browser version:', await browser.version());
    await browser.close();
    return true;
  } catch (err) {
    console.error('Failed to launch:', err.message);
    return false;
  }
}

async function run() {
  const paths = [
    undefined, // Puppeteer default
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];

  for (const path of paths) {
    console.log('\n----------------------------------------');
    const options = {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    };
    if (path) {
      options.executablePath = path;
    }
    const success = await testLaunch(options);
    if (success) {
      console.log('FOUND WORKING CONFIGURATION!');
      continue;
    }

    // Try with different flags if it failed
    if (path) {
      console.log('Retrying with additional flags...');
      const optionsWithFlags = {
        headless: true,
        executablePath: path,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-gpu',
          '--disable-dev-shm-usage',
          '--single-process',
          '--no-zygote'
        ]
      };
      await testLaunch(optionsWithFlags);
    }
  }
}

run();
