import crypto from 'node:crypto';
import readline from 'node:readline';

function generateCredentials(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const iterations = 100000;
  const derived = crypto.pbkdf2Sync(password, Buffer.from(salt, 'hex'), iterations, 32, 'sha256');
  const passwordHash = `pbkdf2_sha256$${iterations}$${salt}$${derived.toString('hex')}`;
  const authSecret = crypto.randomBytes(32).toString('hex');

  console.log('\n=== Cloudflare Pages Environment Variables ===');
  console.log('ADMIN_EMAIL=soudfuad103@gmail.com');
  console.log(`ADMIN_PASSWORD_HASH=${passwordHash}`);
  console.log(`AUTH_SECRET=${authSecret}`);
  console.log('==============================================\n');
}

const argPassword = process.argv[2];
if (argPassword) {
  generateCredentials(argPassword);
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question('Enter the admin password you want to use: ', (answer) => {
    rl.close();
    if (!answer || answer.length < 8) {
      console.error('Please choose a password of at least 8 characters.');
      process.exit(1);
    }
    generateCredentials(answer);
  });
}
