const readline = require('readline');
const { execSync } = require('child_process');
const { generateProductKey, PLANS } = require('./electron/activationCode.cjs');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('====================================================');
console.log('       مولد أكواد تفعيل برنامج الإدارة التربوية      ');
console.log('====================================================\n');
console.log('اختر نوع الترخيص الذي ترغب في توليده:');
console.log(' 1. تجربة لمرة واحدة (تنتهي بمجرد إغلاق البرنامج)');
console.log(' 2. تجربة لمدة 3 أيام');
console.log(' 3. تجربة لمدة 7 أيام');
console.log(' 4. اشتراك شهري (30 يوماً)');
console.log(' 5. اشتراك سنوي (سنة كاملة)');
console.log(' 6. ترخيص دائم مدى الحياة');
console.log(' 0. خروج\n');

rl.question('أدخل رقم الخيار (1-6): ', (answer) => {
  const map = {
    '1': '1',
    '2': '3',
    '3': '7',
    '4': 'M',
    '5': 'Y',
    '6': 'L'
  };

  const planCode = map[answer.trim()];
  if (!planCode) {
    console.log('\nتم الإلغاء.');
    rl.close();
    return;
  }

  const meta = PLANS[planCode];
  const key = generateProductKey(planCode);

  // Copy to Windows clipboard
  try {
    execSync('clip', { input: key });
    console.log('\n====================================================');
    console.log(' نوع الترخيص: ' + meta.nameAr);
    console.log(' كود التفعيل: ' + key);
    console.log('====================================================');
    console.log('>>> [تم نسخ الكود تلقائياً إلى الحافظة (Presse-papiers)] <<<\n');
  } catch {
    console.log('\n كود التفعيل: ' + key + '\n');
  }

  rl.question('اضغط Enter للخروج...', () => {
    rl.close();
  });
});
