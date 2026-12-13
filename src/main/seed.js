// Demo data, generated relative to the day the app first runs, so the worklist
// and the schedule always look live.

function pad(n) { return String(n).padStart(2, '0'); }
function dstr(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function hm(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

function seed(db, h) {
  const now = new Date();
  const today = dstr(now);
  const stamp = `${today} ${hm(now)}:00`;

  const machines = [
    ['XR-1', 'أشعة عادية ١', 'X-Ray 1', 'xray', 'غرفة A', 15],
    ['XR-2', 'أشعة عادية ٢', 'X-Ray 2', 'xray', 'غرفة B', 15],
    ['CT-1', 'مقطعية ١٦ شريحة', 'CT 16-slice', 'ct', 'غرفة C', 20],
    ['MR-1', 'رنين ١.٥ تسلا', 'MRI 1.5T', 'mri', 'غرفة D', 30],
    ['US-1', 'سونار ١', 'Ultrasound 1', 'us', 'غرفة E', 15],
    ['US-2', 'سونار ٢', 'Ultrasound 2', 'us', 'غرفة F', 15],
  ];
  machines.forEach((m) => db.run(
    'INSERT INTO machines(code,name_ar,name_en,modality,room,slot_minutes) VALUES (?,?,?,?,?,?)', m));

  const exams = [
    ['CXR-PA', 'أشعة صدر عادية', 'Chest X-Ray PA', 'xray', 180, 15, 'لا يحتاج تحضير', 'No preparation'],
    ['XR-KNEE', 'أشعة ركبة', 'Knee X-Ray', 'xray', 220, 15, 'لا يحتاج تحضير', 'No preparation'],
    ['XR-LSPINE', 'أشعة فقرات قطنية', 'Lumbar Spine X-Ray', 'xray', 260, 15, 'لا يحتاج تحضير', 'No preparation'],
    ['XR-SINUS', 'أشعة جيوب أنفية', 'Sinus X-Ray', 'xray', 200, 15, 'لا يحتاج تحضير', 'No preparation'],
    ['CT-BRAIN', 'مقطعية مخ', 'CT Brain', 'ct', 900, 20, 'صيام ساعتين', 'Fast 2 hours'],
    ['CT-CHEST', 'مقطعية صدر', 'CT Chest', 'ct', 1400, 20, 'صيام ٤ ساعات + تحليل كرياتينين', 'Fast 4 hours + creatinine test'],
    ['CT-ABD', 'مقطعية بطن وحوض', 'CT Abdomen & Pelvis', 'ct', 1600, 20, 'صيام ٦ ساعات، تصل إلى ٥٠٠ مل ماء', 'Fast 6 hours, drink 500 ml water'],
    ['CT-SINUS', 'مقطعية جيوب أنفية', 'CT Sinus', 'ct', 950, 20, 'لا يحتاج تحضير', 'No preparation'],
    ['MR-BRAIN', 'رنين مخ', 'MRI Brain', 'mri', 1800, 30, 'إزالة كل المعادن، صيام ٤ ساعات', 'Remove all metal, fast 4 hours'],
    ['MR-LSPINE', 'رنين فقرات قطنية', 'MRI Lumbar Spine', 'mri', 1900, 30, 'إزالة كل المعادن', 'Remove all metal'],
    ['MR-KNEE', 'رنين ركبة', 'MRI Knee', 'mri', 1750, 30, 'إزالة كل المعادن', 'Remove all metal'],
    ['US-ABD', 'سونار بطن', 'Abdominal Ultrasound', 'us', 450, 15, 'صيام ٦ ساعات', 'Fast 6 hours'],
    ['US-PELVIS', 'سونار حوض', 'Pelvic Ultrasound', 'us', 500, 15, 'امتلاء المثانة قبل الفحص', 'Full bladder'],
    ['US-THY', 'سونار غدة درقية', 'Thyroid Ultrasound', 'us', 400, 15, 'لا يحتاج تحضير', 'No preparation'],
    ['US-DOP', 'دوبلر أوردة الساق', 'Lower Limb Venous Doppler', 'us', 600, 20, 'لا يحتاج تحضير', 'No preparation'],
  ];
  exams.forEach((e) => db.run(
    'INSERT INTO exams(code,name_ar,name_en,modality,price,duration_minutes,prep_ar,prep_en) VALUES (?,?,?,?,?,?,?,?)', e));

  const doctors = [
    ['DR-01', 'د. أحمد الشريف', 'Dr. Ahmed El-Sherif', '01001234567', 'عيادة النور - المنصورة', 'باطنة', 15],
    ['DR-02', 'د. منى عبد الرحمن', 'Dr. Mona Abdelrahman', '01112345678', 'مركز الصحة - طلخا', 'جراحة عامة', 12],
    ['DR-03', 'د. طارق فهمي', 'Dr. Tarek Fahmy', '01223456789', 'عيادة الأمل', 'عظام', 18],
    ['DR-04', 'د. هبة سليم', 'Dr. Heba Selim', '01034567890', 'عيادة هبة سليم', 'نساء وتوليد', 10],
    ['DR-05', 'د. كريم منصور', 'Dr. Karim Mansour', '01145678901', 'مركز القلب - المنصورة', 'قلب', 20],
    ['DR-06', 'د. سامي رشاد', 'Dr. Samy Rashad', '01256789012', 'عيادة الرشاد', 'أطفال', 10],
  ];
  doctors.forEach((d) => db.run(
    'INSERT INTO doctors(code,name_ar,name_en,phone,clinic,specialty,commission_pct) VALUES (?,?,?,?,?,?,?)', d));

  const rads = [
    ['د. شيرين الحلواني', 'Dr. Shereen El-Halawany', 'أستاذ الأشعة التشخيصية'],
    ['د. يوسف الجندي', 'Dr. Youssef El-Gendy', 'استشاري الأشعة المقطعية'],
    ['د. نهى عادل', 'Dr. Noha Adel', 'أخصائي أشعة'],
  ];
  rads.forEach((r) => db.run('INSERT INTO radiologists(name_ar,name_en,title) VALUES (?,?,?)', r));

  const patients = [
    ['محمد عبد الفتاح', 'Mohamed Abdelfattah', 'male', '1979-04-12', '01001112233', 'المنصورة - شارع الجيش'],
    ['سلمى إبراهيم', 'Salma Ibrahim', 'female', '1992-09-03', '01112223344', 'طلخا - شارع البحر'],
    ['يوسف حسن', 'Youssef Hassan', 'male', '2016-01-22', '01223334455', 'ميت غمر'],
    ['نجلاء سعيد', 'Naglaa Said', 'female', '1968-11-30', '01034445566', 'المنصورة - توريل'],
    ['أحمد ماهر', 'Ahmed Maher', 'male', '1988-06-17', '01145556677', 'دكرنس'],
    ['فاطمة الزهراء', 'Fatma El-Zahraa', 'female', '1995-03-08', '01256667788', 'المنصورة - المحطة'],
    ['عمر خالد', 'Omar Khaled', 'male', '2001-12-02', '01067778899', 'شربين'],
    ['هدى مصطفى', 'Hoda Mostafa', 'female', '1974-07-19', '01178889900', 'طلخا - العبور'],
    ['إسلام رضا', 'Islam Reda', 'male', '1990-02-14', '01289990011', 'المنصورة - سندوب'],
    ['مريم فؤاد', 'Mariam Fouad', 'female', '1983-08-25', '01090001122', 'ميت سلسيل'],
    ['خالد أنور', 'Khaled Anwar', 'male', '1959-05-11', '01101112233', 'المنصورة - المدينة الجامعية'],
    ['نور الهدى', 'Nour El-Hoda', 'female', '2005-10-09', '01212223344', 'الجمالية'],
    ['سيد القاضي', 'Sayed El-Kady', 'male', '1971-01-05', '01023334455', 'بلقاس'],
    ['آية جمال', 'Aya Gamal', 'female', '1998-04-27', '01134445566', 'المنصورة - المشاية'],
  ];
  patients.forEach((p, i) => db.run(
    'INSERT INTO patients(code,name_ar,name_en,gender,birth_date,phone,address,created_at) VALUES (?,?,?,?,?,?,?,?)',
    [`PT-${String(i + 1).padStart(4, '0')}`, p[0], p[1], p[2], p[3], p[4], p[5], `${dstr(addDays(now, -40))} 10:00:00`]));

  // ---- schedule for today, built so the worklist has every state in it ----
  // [machine, exam, patient, doctor, start, status, priority]
  const plan = [
    ['XR-1', 'CXR-PA', 1, 1, '09:00', 'delivered', 'routine'],
    ['XR-1', 'XR-KNEE', 3, 3, '09:20', 'delivered', 'routine'],
    ['XR-1', 'XR-LSPINE', 11, 3, '09:40', 'reported', 'routine'],
    ['XR-1', 'CXR-PA', 13, 1, '10:10', 'reported', 'routine'],
    ['XR-1', 'XR-SINUS', 6, 6, '10:30', 'completed', 'routine'],
    ['XR-1', 'CXR-PA', 9, 1, '11:00', 'completed', 'urgent'],
    ['XR-1', 'XR-KNEE', 5, 3, '11:20', 'in_progress', 'routine'],
    ['XR-1', 'CXR-PA', 8, 1, '11:45', 'arrived', 'routine'],
    ['XR-1', 'XR-LSPINE', 12, 3, '12:10', 'booked', 'routine'],
    ['XR-1', 'CXR-PA', 2, 1, '12:40', 'booked', 'routine'],
    ['XR-2', 'CXR-PA', 10, 1, '09:15', 'delivered', 'routine'],
    ['XR-2', 'XR-KNEE', 7, 3, '09:45', 'reported', 'routine'],
    ['XR-2', 'XR-SINUS', 4, 6, '10:15', 'completed', 'routine'],
    ['XR-2', 'XR-LSPINE', 14, 3, '10:45', 'arrived', 'urgent'],
    ['XR-2', 'CXR-PA', 6, 1, '11:30', 'booked', 'routine'],
    ['CT-1', 'CT-BRAIN', 11, 1, '09:00', 'delivered', 'routine'],
    ['CT-1', 'CT-CHEST', 8, 5, '09:30', 'reported', 'routine'],
    ['CT-1', 'CT-ABD', 5, 2, '10:10', 'completed', 'routine'],
    ['CT-1', 'CT-BRAIN', 13, 1, '10:50', 'in_progress', 'stat'],
    ['CT-1', 'CT-SINUS', 9, 6, '11:30', 'arrived', 'routine'],
    ['CT-1', 'CT-CHEST', 4, 5, '12:10', 'booked', 'urgent'],
    ['CT-1', 'CT-BRAIN', 2, 1, '13:00', 'booked', 'routine'],
    ['MR-1', 'MR-BRAIN', 4, 5, '09:00', 'reported', 'routine'],
    ['MR-1', 'MR-LSPINE', 12, 3, '09:45', 'completed', 'routine'],
    ['MR-1', 'MR-KNEE', 7, 3, '10:30', 'arrived', 'routine'],
    ['MR-1', 'MR-BRAIN', 6, 5, '11:30', 'booked', 'urgent'],
    ['MR-1', 'MR-LSPINE', 1, 3, '12:30', 'booked', 'routine'],
    ['US-1', 'US-ABD', 3, 4, '09:10', 'delivered', 'routine'],
    ['US-1', 'US-PELVIS', 2, 4, '09:30', 'delivered', 'routine'],
    ['US-1', 'US-THY', 6, 1, '09:50', 'reported', 'routine'],
    ['US-1', 'US-ABD', 10, 4, '10:20', 'completed', 'routine'],
    ['US-1', 'US-DOP', 11, 5, '10:50', 'in_progress', 'urgent'],
    ['US-1', 'US-PELVIS', 14, 4, '11:20', 'arrived', 'routine'],
    ['US-1', 'US-ABD', 9, 4, '11:50', 'booked', 'routine'],
    ['US-1', 'US-THY', 13, 1, '12:30', 'booked', 'routine'],
    ['US-2', 'US-ABD', 5, 2, '09:20', 'delivered', 'routine'],
    ['US-2', 'US-PELVIS', 8, 4, '09:40', 'completed', 'routine'],
    ['US-2', 'US-THY', 12, 1, '10:10', 'booked', 'routine'],
    ['US-2', 'US-DOP', 4, 5, '10:40', 'booked', 'routine'],
  ];

  const modDur = {};
  exams.forEach((e) => { modDur[e[0]] = e[5]; });
  const priceOf = {};
  exams.forEach((e) => { priceOf[e[0]] = e[4]; });

  const startTimes = {};
  let seq = 1;
  const appts = [];
  plan.forEach((row) => {
    const [mcode, ecode, pIdx, docIdx, start, status, priority] = row;
    const m = machines.findIndex((x) => x[0] === mcode) + 1;
    const ex = exams.findIndex((x) => x[0] === ecode) + 1;
    const dur = modDur[ecode];
    const [hh, mm] = start.split(':').map(Number);
    const endMin = hh * 60 + mm + dur;
    const end = `${pad(Math.floor(endMin / 60))}:${pad(endMin % 60)}`;
    const code = `A-${String(1000 + seq).padStart(4, '0')}`;
    seq += 1;
    db.run(
      `INSERT INTO appointments(code,patient_id,machine_id,exam_id,doctor_id,radiologist_id,start_at,end_at,status,priority,notes,created_at,started_at,completed_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [code, pIdx, m, ex, docIdx, null, `${today} ${start}`, `${today} ${end}`, status, priority, null,
        `${dstr(addDays(now, -3))} 12:00:00`,
        ['in_progress', 'completed', 'reported', 'delivered'].includes(status) ? `${today} ${start}` : null,
        ['completed', 'reported', 'delivered'].includes(status) ? `${today} ${end}` : null]);
    appts.push({ code, patient: pIdx, machine: m, exam: ex, price: priceOf[ecode], status, start, end, doctor: docIdx });
  });

  // ---- report templates ----
  const tpl = [
    ['TPL-CT-BRAIN', 'ct', 'مقطعية مخ - طبيعي', 'CT Brain - Normal',
      'صور مقطعية محورية للمخ بدون صبغة، شرائح ٥ مم من قاعدة الجمجمة حتى القمة.',
      'Axial CT images of the brain without contrast, 5 mm slices from skull base to vertex.',
      'المخ والحفرة الخلفية بحجم وموضع طبيعي. لا يوجد نزيف داخل المخ أو تحت الأم العنكبوتية. لا يوجد احتشاء أو كتلة. البطينان بحجم طبيعي وموضع متوسط. لا يوجد انزياح خط الوسط. العظام المفحوصة سليمة.',
      'Brain and posterior fossa are normal in size and position. No intra-axial or subarachnoid haemorrhage. No infarct or mass lesion. Ventricles are normal in size and midline. No midline shift. Visualised bone is intact.',
      'لا توجد علامات مرضية بالأشعة المقطعية للمخ.',
      'No acute intracranial abnormality on CT.'],
    ['TPL-CT-CHEST', 'ct', 'مقطعية صدر - طبيعي', 'CT Chest - Normal',
      'صور مقطعية للصدر بدون صبغة، شرائح ٢.٥ مم مع إعادة بناء.',
      'Non-contrast CT of the chest, 2.5 mm slices with reconstructions.',
      'الرئتان خاليتان من الكتل أو التكثفات. لا يوجد انصباب بلوري. الشعب الهوائية الرئيسية سالكة. العقد المنصفية غير متضخمة. لا يوجد تمدد بالأورطي. العظام المفحوصة سليمة.',
      'Lungs are clear with no masses or consolidation. No pleural effusion. Main airways are patent. No mediastinal lymphadenopathy. No aortic dilatation. Visualised bones are intact.',
      'لا توجد علامات مرضية بالأشعة المقطعية للصدر.',
      'No acute cardiopulmonary abnormality on CT.'],
    ['TPL-MR-BRAIN', 'mri', 'رنين مخ - طبيعي', 'MRI Brain - Normal',
      'صور رنين مغناطيسي للمخ في المستويات المحورية والسهمية والتاجية، T1 وT2 وFLAIR وDWI بدون صبغة.',
      'MRI of the brain in axial, sagittal and coronal planes, T1, T2, FLAIR and DWI without contrast.',
      'إشارة المخ طبيعية في كل التسلسلات. لا يوجد احتشاء حديث أو قديم. المادة البيضاء سليمة. البطينان والمسافات تحت العنكبوتية بحجم طبيعي للعمر. لا يوجد كتلة أو تجمع دموي. الغدة النخامية طبيعية.',
      'Brain parenchyma shows normal signal on all sequences. No acute or chronic infarct. White matter is normal. Ventricles and subarachnoid spaces are age-appropriate. No mass or haemorrhage. Pituitary gland is normal.',
      'لا توجد علامات مرضية بالرنين المغناطيسي للمخ.',
      'Normal MRI of the brain.'],
    ['TPL-MR-LSPINE', 'mri', 'رنين فقرات قطنية', 'MRI Lumbar Spine',
      'صور رنين مغناطيسي للفقرات القطنية في المستويين السهمي والمحوري، T1 وT2.',
      'MRI of the lumbar spine, sagittal and axial T1 and T2 sequences.',
      'استقامة الفقرات القطنية طبيعية. لا يوجد انزلاق غضروفي واضح. القناة الشوكية كافية الاتساع. لا يوجد ضغط على الجذور العصبية. إشارة النخاع طبيعية. لا يوجد كسر أو ارتشاح.',
      'Lumbar alignment is normal. No significant disc herniation. Spinal canal is adequately capacious. No nerve root compression. Cord signal is normal. No fracture or infiltration.',
      'تغيرات فقرية بسيطة دون ضغط على الجذور العصبية.',
      'Mild degenerative changes without nerve root compression.'],
    ['TPL-US-ABD', 'us', 'سونار بطن - طبيعي', 'Abdominal Ultrasound - Normal',
      'فحص سونار للبطن بعد صيام ٦ ساعات.',
      'Abdominal ultrasound after 6 hours fasting.',
      'الكبد بحجم طبيعي ونسيج متجانس، لا يوجد كتل. المرارة بحجم طبيعي بدون حصوات أو سماكة بالجدار. البنكرياس والطحال طبيعيان. الكليتان بحجم وموضع طبيعي بدون حصوات أو اتساع بالحوض. لا يوجد سائل حر بالبطن.',
      'Liver is normal in size with homogeneous echotexture, no focal lesion. Gallbladder is normal without stones or wall thickening. Pancreas and spleen are normal. Both kidneys are normal in size and position without stones or pelvicalyceal dilatation. No free fluid.',
      'لا توجد علامات مرضية بسونار البطن.',
      'Normal abdominal ultrasound.'],
    ['TPL-US-PELVIS', 'us', 'سونار حوض', 'Pelvic Ultrasound',
      'فحص سونار للحوض عبر البطن مع امتلاء المثانة.',
      'Transabdominal pelvic ultrasound with a full bladder.',
      'الرحم بحجم وموضع طبيعي، خطوط الطمث منتظمة. لا يوجد كتل بالرحم أو المبايض. المبايض بحجم طبيعي. لا يوجد سائل حر بالحوض.',
      'Uterus is normal in size and position with regular endometrial stripes. No uterine or adnexal masses. Ovaries are normal in size. No free pelvic fluid.',
      'لا توجد علامات مرضية بسونار الحوض.',
      'Normal pelvic ultrasound.'],
    ['TPL-XR-CXR', 'xray', 'أشعة صدر عادية', 'Chest X-Ray',
      'صورة صدر عادية في الوضع الواقف، اتجاه خلفي-أمامي.',
      'Erect chest radiograph, PA projection.',
      'الرئتان خاليتان من التكثفات أو الكتل. لا يوجد انصباب بلوري. القلب بحجم طبيعي. المنصف طبيعي. الحجابان منتظمان. العظام المفحوصة سليمة.',
      'Lungs are clear without consolidation or mass. No pleural effusion. Cardiac silhouette is normal in size. Mediastinum is unremarkable. Hemidiaphragms are well defined. Visualised bones are intact.',
      'لا توجد علامات مرضية بأشعة الصدر.',
      'Normal chest radiograph.'],
    ['TPL-XR-BONE', 'xray', 'أشعة عظام', 'Bone X-Ray',
      'صور عادية للعظم المطلوب في مستويين.',
      'Radiographs of the requested bone in two projections.',
      'المحاذاة العظمية طبيعية. لا يوجد كسر أو خلع. المسافات المفصلية محفوظة. لا يوجد ارتشاح عظمي أو تغير بالأنسجة الرخوة.',
      'Bony alignment is normal. No fracture or dislocation. Joint spaces are preserved. No osseous lesion or soft tissue abnormality.',
      'لا يوجد كسر أو خلع.',
      'No fracture or dislocation.'],
  ];
  tpl.forEach((t) => db.run(
    'INSERT INTO report_templates(code,modality,name_ar,name_en,technique_ar,technique_en,findings_ar,findings_en,impression_ar,impression_en) VALUES (?,?,?,?,?,?,?,?,?,?)', t));

  // ---- reports for the reported/delivered exams ----
  const finalAppts = appts.filter((a) => ['reported', 'delivered'].includes(a.status));
  finalAppts.forEach((a, i) => {
    const modality = machines[a.machine - 1][3];
    const map = { ct: 'TPL-CT-BRAIN', mri: 'TPL-MR-LSPINE', us: 'TPL-US-ABD', xray: 'TPL-XR-CXR', mammo: 'TPL-XR-BONE' };
    const code = map[modality];
    const t = tpl.find((x) => x[0] === code);
    const rad = (i % 3) + 1;
    db.run(
      `INSERT INTO reports(appointment_id,radiologist_id,template_code,clinical_notes,technique,findings,impression,recommendation,status,created_at,finalized_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [a.code ? appts.indexOf(a) + 1 : null, rad, code,
        i % 3 === 0 ? 'صداع متكرر من أسبوعين، لا يوجد تاريخ إصابات.' : (i % 3 === 1 ? 'متابعة بعد علاج تحفظي.' : 'ألم أسفل الظهر يمتد للساق اليمنى.'),
        t[4], t[6], t[8], '', 'final',
        `${today} ${a.end}:00`, `${today} ${a.end}:00`]);
  });

  // ---- invoices for everything that reached the machine ----
  const billed = appts.filter((a) => ['completed', 'reported', 'delivered'].includes(a.status));
  billed.forEach((a, i) => {
    const number = `INV-${String(1001 + i)}`;
    const disc = i % 5 === 0 ? 50 : 0;
    const total = a.price - disc;
    const paid = a.status === 'delivered' ? total : (i % 2 === 0 ? total : Math.round(total / 2));
    const status = paid >= total ? 'paid' : (paid > 0 ? 'partial' : 'unpaid');
    const exName = exams[a.exam - 1];
    db.run(
      'INSERT INTO invoices(number,patient_id,appointment_id,issued_at,subtotal,discount,total,paid,status) VALUES (?,?,?,?,?,?,?,?,?)',
      [number, a.patient, appts.indexOf(a) + 1, `${today} ${a.start}:00`, a.price, disc, total, paid, status]);
    const invId = db.exec('SELECT last_insert_rowid() AS id')[0].values[0][0];
    db.run('INSERT INTO invoice_items(invoice_id,description_ar,description_en,qty,price,total) VALUES (?,?,?,?,?,?)',
      [invId, exName[1], exName[2], 1, a.price, a.price]);
    if (paid > 0) {
      db.run('INSERT INTO payments(invoice_id,paid_at,amount,method,ref) VALUES (?,?,?,?,?)',
        [invId, `${today} ${a.start}:00`, paid, i % 3 === 0 ? 'card' : 'cash', i % 3 === 0 ? `POS-${2000 + i}` : null]);
    }
  });

  // ---- deliveries for the delivered ones ----
  const delivered = appts.filter((a) => a.status === 'delivered');
  delivered.forEach((a, i) => {
    db.run('INSERT INTO deliveries(appointment_id,recipient_name,relation,films,media,report_copy,delivered_at,note) VALUES (?,?,?,?,?,?,?,?)',
      [appts.indexOf(a) + 1, patients[a.patient - 1][0], i % 3 === 0 ? 'المريض نفسه' : 'مرافق', 2, i % 2 === 0 ? 'film' : 'cd', 1,
        `${today} ${a.end}:30`, null]);
  });

  // ---- a couple of tomorrow's bookings so the day grid isn't empty tomorrow ----
  const tomorrow = dstr(addDays(now, 1));
  [['CT-1', 'CT-BRAIN', 5, 1, '09:00'], ['MR-1', 'MR-BRAIN', 8, 5, '10:00'], ['US-1', 'US-ABD', 7, 4, '11:00'], ['XR-1', 'CXR-PA', 12, 1, '12:00']]
    .forEach((r, i) => {
      const m = machines.findIndex((x) => x[0] === r[0]) + 1;
      const ex = exams.findIndex((x) => x[0] === r[1]) + 1;
      const dur = modDur[r[1]];
      const [hh, mm] = r[4].split(':').map(Number);
      const endMin = hh * 60 + mm + dur;
      db.run(
        `INSERT INTO appointments(code,patient_id,machine_id,exam_id,doctor_id,radiologist_id,start_at,end_at,status,priority,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [`A-${String(2000 + i).padStart(4, '0')}`, r[2], m, ex, r[3], null, `${tomorrow} ${r[4]}`,
          `${tomorrow} ${pad(Math.floor(endMin / 60))}:${pad(endMin % 60)}`, 'booked', 'routine', stamp]);
    });

  // ---- settings ----
  const settings = {
    centre_name_ar: 'مركز شعاع للأشعة التشخيصية',
    centre_name_en: 'Shuaa Diagnostic Imaging Centre',
    address_ar: 'شارع الجمهورية، المنصورة، الدقهلية',
    address_en: 'Gomhoria St, Mansoura, Dakahlia',
    phone: '050 234 5678',
    phone2: '0100 123 4567',
    tax_id: '512-884-903',
    currency: 'EGP',
    vat_pct: '0',
    footer_note_ar: 'التقرير صادر عن مركز شعاع للأشعة التشخيصية ولا يُغني عن المتابعة مع الطبيب المعالج.',
    footer_note_en: 'Report issued by Shuaa Diagnostic Imaging Centre. It does not replace clinical follow-up with your physician.',
  };
  Object.entries(settings).forEach(([k, v]) => db.run('INSERT INTO settings(key,value) VALUES (?,?)', [k, v]));
}

module.exports = { seed };
