// Enumerated values are stored as stable codes and rendered through these maps.
// A label is never written to the database: the reader's language is decided at render.
export const APPT_STATUS = { confirmed: 'مؤكد', waiting: 'في الانتظار', completed: 'مكتمل', cancelled: 'ملغي', no_show: 'لم يحضر' };
export const APPT_KIND = { exam: 'كشف', consultation: 'استشارة', follow_up: 'متابعة' };
export const INV_STATUS = { paid: 'مدفوعة', unpaid: 'غير مدفوعة', partial: 'مدفوع جزئيًا' };
export const INV_METHOD = { cash: 'كاش', card: 'فيزا', credit: 'آجل' };
export const LAB_STATUS = { requested: 'مطلوب', in_progress: 'قيد التنفيذ', ready: 'جاهز' };
export const MSG_STATUS = { new: 'جديد', read: 'مقروء', replied: 'تم الرد' };
export const MSG_CHANNEL = { whatsapp: 'واتساب', call: 'اتصال', web: 'الموقع' };
export const GENDER = { male: 'ذكر', female: 'أنثى' };
export const BLOOD = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
export const LOCALES = ['ar', 'en'];

// Unknown values pass through unchanged rather than being guessed at.
export const label = (map, code) => map[code] || code;
