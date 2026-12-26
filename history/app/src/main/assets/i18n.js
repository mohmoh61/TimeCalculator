/* English / Arabic. The app is written in English; this translates what is shown, never what you typed. */
(()=>{
const AR={
'+ New flight':'+ رحلة جديدة','Archive':'الأرشيف','Settings':'الإعدادات','Copy report and open company site':'انسخ التقرير وافتح موقع الشركة','Could not open the browser':'تعذر فتح المتصفح','Alarm volume is zero':'صوت المنبه صفر','Share report':'إرسال التقرير','Mark report sent':'تم إرسال التقرير','The alarm may not ring: check settings':'المنبه ممكن ما يرنش: راجع الإعدادات','Notifications are off':'الإشعارات مقفولة','Exact alarms are off':'المنبهات الدقيقة مقفولة','Full screen alarm is not allowed':'منبه ملء الشاشة غير مسموح','Battery saver may stop the alarm':'توفير البطارية ممكن يوقف المنبه','Fix':'إصلاح','Xiaomi: turn on Autostart for this app':'شاومي: فعل التشغيل التلقائي (Autostart) للتطبيق','Open app settings':'افتح إعدادات التطبيق','Alarm: On':'المنبه: مفعل','Alarm: Off':'المنبه: مغلق','Alarm before departure':'المنبه قبل الإقلاع بـ','Hours':'ساعات','Minutes':'دقائق','Send backup':'إرسال النسخة','Take photo':'التقاط صورة','Save to gallery':'حفظ في المعرض','Share':'مشاركة','Saved to gallery':'تم الحفظ في المعرض','Could not save the photo':'تعذر حفظ الصورة','Could not share the photo':'تعذرت مشاركة الصورة','Test alarm':'تجربة المنبه','Alarm in 10 seconds':'المنبه بعد 10 ثواني','No upcoming alarm':'لا يوجد منبه قادم','Import roster':'استيراد الجدول','Paste your roster here':'الزق الجدول هنا','Import':'استيراد','No flights found in this text':'لم يتم العثور على رحلات في النص','Date: newest first ↓':'التاريخ: الأحدث أولاً ↓','Date: oldest first ↑':'التاريخ: الأقدم أولاً ↑',
'Search by date':'بحث بالتاريخ','Clear search':'مسح البحث','Search by destination':'بحث بالوجهة','No matching flights':'لا توجد رحلات مطابقة','No flights this month':'لا توجد رحلات هذا الشهر','Backup':'نسخة احتياطية','Restore':'استرجاع','Back':'رجوع',
'Trip name':'اسم الرحلة','Trip type':'نوع الرحلة','Turnaround':'ذهاب وعودة','Layover':'مبيت','Nights':'عدد الليالي','Crew count':'عدد الطاقم',
'Report sent to management':'تم إرسال التقرير للإدارة','Report date':'تاريخ التقرير','Cancel':'إلغاء','Save':'حفظ','Edit':'تعديل','Delete':'مسح',
'Discard?':'تجاهل التعديل؟','Confirm?':'تأكيد المسح؟','Outbound':'الذهاب','Return':'العودة','Date':'التاريخ','Flight No.':'رقم الرحلة',
'Scheduled dep.':'الإقلاع المحدد','Actual dep.':'الإقلاع الفعلي','Aircraft type':'نوع الطائرة','Aircraft reg.':'تسجيل الطائرة',
'Business pax':'ركاب رجال الأعمال','Economy pax':'ركاب السياحية','Passengers (total)':'إجمالي الركاب','Delay':'التأخير','Events':'الأحداث',
'Crew rest':'راحة الطاقم','Open rest calculator':'افتح حاسبة الراحة','Add photos':'إضافة صور','Flight':'رحلة','Flights':'عدد الرحلات',
'Layover nights':'ليالي المبيت','Reports not sent':'تقارير لم تُرسل','Report not sent':'التقرير لم يُرسل','Report sent':'تم إرسال التقرير',
'No saved flights':'لا توجد رحلات محفوظة','Nothing to back up yet':'لا يوجد ما يتم حفظه','Backup works in the app only':'النسخ يعمل داخل التطبيق فقط','Backup cancelled':'تم إلغاء النسخ',
'Backup failed':'فشل النسخ','This is not a valid backup file':'هذا ليس ملف نسخة احتياطية صحيح',
'Could not save. Check phone storage.':'تعذر الحفظ. راجع مساحة الموبايل','Adding photos...':'جاري إضافة الصور...',
'Set the outbound date':'حدد تاريخ الذهاب','Return date is before outbound':'تاريخ العودة قبل الذهاب',
'Enter times as 4 digits, 00:00 to 23:59':'اكتب الوقت 4 أرقام من 00:00 إلى 23:59','Storage is not available on this phone':'التخزين غير متاح على الموبايل',
'REMAINING':'المتبقي','Takeoff':'الإقلاع','Landing':'الهبوط','1st Serv':'الخدمة الأولى','2nd Serv':'الخدمة الثانية',
'Break 1':'بريك 1','Break 2':'بريك 2','Breaks':'البريكات','SEC':'SEC','Done':'تم','Close':'إغلاق','Del':'مسح','1st':'الأول','2nd':'الثاني',
'Rest':'الراحة','h':'س','Too short':'الوقت قصير جداً','Set Takeoff & Landing':'حدد الإقلاع والهبوط'};
const MONTHS={January:'يناير',February:'فبراير',March:'مارس',April:'أبريل',May:'مايو',June:'يونيو',July:'يوليو',August:'أغسطس',September:'سبتمبر',October:'أكتوبر',November:'نوفمبر',December:'ديسمبر'};
const one=s=>AR[s]||s;
const RULES=[
  [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/,m=>MONTHS[m[1]]+' '+m[2]],
  [/^Reports not sent - (.+)$/,m=>'تقارير لم تُرسل - '+say(m[1])],
  [/^Layover, (\d+) night\(s\)$/,m=>'مبيت، '+m[1]+' ليلة'],
  [/^(\d+) flight\(s\)$/,m=>m[1]+' رحلة'],
  [/^Report sent (.+)$/,m=>'تم إرسال التقرير \u200E'+m[1]],
  [/^Restored (\d+) flight\(s\)$/,m=>'تم استرجاع '+m[1]+' رحلة'],
  [/^Backup saved: (\d+) flight\(s\)$/,m=>'تم حفظ '+m[1]+' رحلة'],
  [/^(\d+) photo\(s\) could not be added$/,m=>'تعذر إضافة '+m[1]+' صورة'],
  [/^(.+):$/,m=>one(m[1])+':'],
  [/^Added (\d+), updated (\d+), already saved (\d+), not read (\d+)$/,m=>`تمت إضافة ${m[1]}، تحديث ${m[2]}، محفوظة من قبل ${m[3]}، لم تُقرأ ${m[4]}`],
  [/^Next alarm: (.*)$/,m=>`المنبه القادم: ${m[1]}`],
  [/^Last alarm rang: (.*)$/,m=>`آخر منبه رن: ${m[1]}`],
  [/^Delay: (.*)$/,m=>'التأخير: '+m[1]],
  [/^(\d{4}-\d\d-\d\d)$/,m=>'\u200E'+m[1]],
  [/^(\d+:\d\d) h$/,m=>m[1]+' س'],
  [/^Rest P\.(\d)$/,m=>'راحة '+m[1]],
  [/^(1st Serv|2nd Serv) (\+.+)$/,m=>one(m[1])+' '+m[2]]];
function say(s){
  if(AR[s])return AR[s];
  for(const[re,f]of RULES){const m=re.exec(s);if(m)return f(m)}
  return s;
}
let lang='en';
try{lang=localStorage.getItem('lang')==='ar'?'ar':'en'}catch(e){}
function text(n){
  const p=n.parentElement;
  if(!p||p.closest('script,style,textarea,[dir=auto],[data-keep]'))return;
  if(n.data!==n._shown)n._en=n.data; // the app wrote something new
  const t=n._en.trim();
  const out=lang==='ar'&&t?n._en.replace(t,()=>say(t)):n._en;
  n._shown=out;if(n.data!==out)n.data=out;
}
function walk(root){
  if(root.nodeType===3)return text(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))text(n);
}
function apply(){
  document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  walk(document.body);
  const b=document.getElementById('lang');if(b)b.textContent=lang==='ar'?'English':'عربي';
}
new MutationObserver(list=>{for(const m of list){if(m.type==='characterData')text(m.target);else m.addedNodes.forEach(walk)}})
  .observe(document.body,{subtree:true,childList:true,characterData:true});
apply();
window.toggleLang=()=>{lang=lang==='ar'?'en':'ar';try{localStorage.setItem('lang',lang)}catch(e){}apply()};
})();
