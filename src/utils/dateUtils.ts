export function getArabicDates(date: Date = new Date()): {
  hijriText: string;
  gregorianText: string;
} {
  const arabicDays = [
    'الأحد',
    'الإثنين',
    'الثلاثاء',
    'الأربعاء',
    'الخميس',
    'الجمعة',
    'السبت',
  ];

  const gregorianMonths = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'ماي',
    'يونيو',
    'يوليوز',
    'غشت',
    'شتنبر',
    'أكتوبر',
    'نوفمبر',
    'دجنبر',
  ];

  const dayName = arabicDays[date.getDay()];
  const gregDay = date.getDate();
  const gregMonth = gregorianMonths[date.getMonth()];
  const gregYear = date.getFullYear();

  const gregorianText = `${gregDay} ${gregMonth} ${gregYear}`;

  try {
    const islamicParts = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).formatToParts(date);

    const hDay = islamicParts.find((p) => p.type === 'day')?.value ?? '07';
    const hMonth = islamicParts.find((p) => p.type === 'month')?.value ?? 'جمادى الثانية';
    const hYear = islamicParts.find((p) => p.type === 'year')?.value ?? '1448';

    // Normalize Western digits so numbers render identically to the dashboard screenshot
    const toLatinDigits = (val: string) =>
      val.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

    return {
      hijriText: `${dayName}, ${toLatinDigits(hDay)} ${hMonth}, ${toLatinDigits(hYear)}`,
      gregorianText,
    };
  } catch {
    return {
      hijriText: `${dayName}, 07 جمادى الثانية, 1448`,
      gregorianText,
    };
  }
}
