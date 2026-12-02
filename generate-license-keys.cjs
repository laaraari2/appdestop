// أداة توليد أكواد التفعيل لبرنامج المعين للإدارة التربوية
const { generateProductKey, PLANS } = require('./electron/activationCode.cjs');

console.log('=================================================================');
console.log('        المعين للإدارة التربوية - مولد أكواد التفعيل الرسمية');
console.log('=================================================================\n');

console.log('1. اشتراك الموسم الدراسي (ينتهي في 30 يونيو 2027):');
console.log('   كود سنوي:   ', generateProductKey('Y'));
console.log('   كود موسمي:  ', generateProductKey('S'));
console.log('');

console.log('2. ترخيص دائم مدى الحياة (غير محدد الصلاحية):');
console.log('   كود دائم:   ', generateProductKey('L'));
console.log('');

console.log('3. اشتراك شهري (30 يوماً من تاريخ التفعيل):');
console.log('   كود شهري:   ', generateProductKey('M'));
console.log('');

console.log('=================================================================');
console.log('ملاحظة: يمكنك إعطاء أي كود من الأكواد أعلاه للعميل لتفعيله فوراً.');
console.log('=================================================================');
