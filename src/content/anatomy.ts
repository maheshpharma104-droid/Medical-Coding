/* Anatomy content for the visual learning module. Original educational text written for this platform.
 * ICD-10-CM chapter ranges are the published chapter structure of ICD-10-CM; individual codes are not listed here. */

export interface Part { id: string; name: string; what: string; codingTip?: string }
export interface WordPart { part: string; meaning: string; example: string }
export interface Condition { name: string; plain: string; coderNote: string }
export interface BodySystem {
  key: string;
  name: string;
  organ: string;
  color: string;
  chapter: { range: string; title: string };
  summary: string;
  parts: Part[];
  wordParts: WordPart[];
  conditions: Condition[];
}

export const SYSTEMS: BodySystem[] = [
  {
    key: "cardiovascular", name: "Cardiovascular system", organ: "Heart and blood vessels", color: "#E5484D",
    chapter: { range: "I00–I99", title: "Diseases of the circulatory system" },
    summary: "The heart pumps blood through two circuits: the right side sends blood to the lungs to pick up oxygen, the left side sends oxygen-rich blood to the whole body.",
    parts: [
      { id: "ra", name: "Right atrium", what: "Receives oxygen-poor blood from the body through the superior and inferior vena cava.", codingTip: "Atrial fibrillation and flutter start in the atria; the type (paroxysmal, persistent, permanent) changes the code." },
      { id: "rv", name: "Right ventricle", what: "Pumps oxygen-poor blood into the pulmonary artery towards the lungs.", codingTip: "Right heart failure is often caused by lung disease; documentation of the cause matters." },
      { id: "la", name: "Left atrium", what: "Receives oxygen-rich blood returning from the lungs through the pulmonary veins." },
      { id: "lv", name: "Left ventricle", what: "The strongest chamber. Pumps oxygen-rich blood into the aorta for the whole body.", codingTip: "Heart failure is coded by type (systolic/HFrEF, diastolic/HFpEF, combined) and acuity (acute, chronic, acute on chronic)." },
      { id: "aorta", name: "Aorta", what: "The body's largest artery, carrying blood from the left ventricle.", codingTip: "Aortic aneurysm codes depend on site (thoracic, abdominal) and whether it has ruptured." },
      { id: "pa", name: "Pulmonary artery", what: "Carries blood from the right ventricle to the lungs." },
      { id: "svc", name: "Superior vena cava", what: "Large vein returning blood from the head and arms to the right atrium." },
      { id: "coronary", name: "Coronary arteries", what: "Small arteries on the heart's surface that feed the heart muscle itself.", codingTip: "Narrowing causes coronary artery disease; with angina, ICD-10-CM has combination codes, so you do not code the angina separately." },
      { id: "valves", name: "Heart valves", what: "Four one-way doors (tricuspid, pulmonary, mitral, aortic) that keep blood moving forward." },
    ],
    wordParts: [
      { part: "cardi/o", meaning: "heart", example: "cardiomyopathy: disease of heart muscle" },
      { part: "angi/o", meaning: "vessel", example: "angioplasty: repair of a vessel" },
      { part: "ather/o", meaning: "fatty plaque", example: "atherosclerosis: hardening by plaque" },
      { part: "-emia", meaning: "blood condition", example: "ischemia: reduced blood supply" },
      { part: "brady- / tachy-", meaning: "slow / fast", example: "tachycardia: fast heart rate" },
    ],
    conditions: [
      { name: "Hypertension", plain: "Blood pressure that stays too high.", coderNote: "ICD-10-CM presumes a link between hypertension and heart disease or chronic kidney disease, which leads to combination codes." },
      { name: "Heart failure", plain: "The heart cannot pump enough blood for the body's needs.", coderNote: "Look for type and acuity in the note; an unspecified code is a common audit finding." },
      { name: "Atrial fibrillation", plain: "Irregular, often fast heartbeat from the atria.", coderNote: "Commonly treated with anticoagulants; the medication list supports MEAT." },
      { name: "Myocardial infarction", plain: "Heart attack: part of the heart muscle dies from lack of blood.", coderNote: "ICD-10-CM treats an MI as acute for 4 weeks; after that, history-of or old MI codes apply." },
    ],
  },
  {
    key: "respiratory", name: "Respiratory system", organ: "Airways and lungs", color: "#3E9BF0",
    chapter: { range: "J00–J99", title: "Diseases of the respiratory system" },
    summary: "Air travels down the trachea into the bronchi and ends in millions of tiny air sacs (alveoli), where oxygen enters the blood and carbon dioxide leaves.",
    parts: [
      { id: "trachea", name: "Trachea", what: "The windpipe: a tube of cartilage rings from the larynx to the bronchi." },
      { id: "bronchi", name: "Bronchi", what: "The two main branches of the trachea, one to each lung, dividing into smaller bronchioles.", codingTip: "Bronchitis is coded by acuity; chronic bronchitis with airflow obstruction falls under COPD." },
      { id: "rlung", name: "Right lung", what: "Has three lobes: upper, middle and lower." },
      { id: "llung", name: "Left lung", what: "Has two lobes (upper and lower), leaving room for the heart.", codingTip: "Pneumonia codes depend on the organism when documented; do not assume an organism from a lab result alone." },
      { id: "alveoli", name: "Alveoli", what: "Tiny air sacs where gas exchange happens." },
      { id: "diaphragm", name: "Diaphragm", what: "Dome-shaped muscle under the lungs; contracting it pulls air in." },
      { id: "pleura", name: "Pleura", what: "Thin double layer lining the lungs and chest wall.", codingTip: "Pleural effusion is often a sign of another condition; code it separately only when it is treated or evaluated on its own." },
    ],
    wordParts: [
      { part: "pneum/o, pulmon/o", meaning: "lung, air", example: "pneumonia: lung inflammation" },
      { part: "bronch/o", meaning: "bronchus", example: "bronchoscopy: looking into the bronchi" },
      { part: "-pnea", meaning: "breathing", example: "dyspnea: difficult breathing" },
      { part: "thorac/o", meaning: "chest", example: "thoracentesis: drawing fluid from the chest" },
    ],
    conditions: [
      { name: "COPD", plain: "Long-term lung disease that blocks airflow (emphysema, chronic bronchitis).", coderNote: "Acute exacerbation and lower respiratory infection change the code; read the assessment carefully." },
      { name: "Asthma", plain: "Airways narrow and swell, often in attacks.", coderNote: "Coded by severity (mild intermittent to severe persistent) and whether it is complicated." },
      { name: "Pneumonia", plain: "Infection that inflames the air sacs.", coderNote: "Code the organism only when the provider documents it." },
      { name: "Respiratory failure", plain: "Lungs cannot keep oxygen or carbon dioxide at safe levels.", coderNote: "Acute, chronic or acute on chronic, with hypoxia or hypercapnia: all must be documented." },
    ],
  },
  {
    key: "urinary", name: "Urinary system", organ: "Kidneys and bladder", color: "#D4A72C",
    chapter: { range: "N00–N99", title: "Diseases of the genitourinary system" },
    summary: "The kidneys filter waste from the blood and make urine, which flows down the ureters to the bladder and leaves through the urethra.",
    parts: [
      { id: "rkidney", name: "Right kidney", what: "Bean-shaped filter, sitting slightly lower than the left because of the liver." },
      { id: "lkidney", name: "Left kidney", what: "Each kidney has about a million nephrons, its filtering units.", codingTip: "Chronic kidney disease is staged 1 to 5 and ESRD using the eGFR the provider documents." },
      { id: "cortex", name: "Renal cortex", what: "Outer layer of the kidney where blood is filtered." },
      { id: "pelvis", name: "Renal pelvis", what: "Funnel collecting urine before it enters the ureter." },
      { id: "ureter", name: "Ureters", what: "Two tubes carrying urine from the kidneys to the bladder.", codingTip: "Stones are coded by site: kidney, ureter, bladder." },
      { id: "bladder", name: "Bladder", what: "Muscular bag that stores urine." },
      { id: "urethra", name: "Urethra", what: "Tube carrying urine out of the body." },
    ],
    wordParts: [
      { part: "nephr/o, ren/o", meaning: "kidney", example: "nephropathy: kidney disease" },
      { part: "cyst/o", meaning: "bladder", example: "cystitis: bladder inflammation" },
      { part: "ur/o", meaning: "urine", example: "urinalysis: testing urine" },
      { part: "-lithiasis", meaning: "stones", example: "nephrolithiasis: kidney stones" },
    ],
    conditions: [
      { name: "Chronic kidney disease", plain: "Slow, lasting loss of kidney function.", coderNote: "With diabetes or hypertension, ICD-10-CM links them; also add the CKD stage code." },
      { name: "Acute kidney injury", plain: "Sudden drop in kidney function, often reversible.", coderNote: "Documented as AKI or acute renal failure; not the same as CKD." },
      { name: "Urinary tract infection", plain: "Infection anywhere in the urinary tract.", coderNote: "Add the organism code when the provider documents it." },
    ],
  },
  {
    key: "digestive", name: "Digestive system", organ: "Stomach, liver and intestines", color: "#E07B39",
    chapter: { range: "K00–K95", title: "Diseases of the digestive system" },
    summary: "Food moves from the mouth through the oesophagus, stomach, small intestine and large intestine. The liver, gallbladder and pancreas add digestive juices.",
    parts: [
      { id: "esophagus", name: "Oesophagus", what: "Muscular tube from throat to stomach.", codingTip: "GERD is coded with or without oesophagitis." },
      { id: "stomach", name: "Stomach", what: "Mixes food with acid and enzymes." },
      { id: "liver", name: "Liver", what: "Largest internal organ: makes bile, processes nutrients and drugs.", codingTip: "Cirrhosis codes depend on the cause, such as alcoholic or non-alcoholic." },
      { id: "gallbladder", name: "Gallbladder", what: "Stores bile from the liver.", codingTip: "Removal is a cholecystectomy; open or laparoscopic approach is a key detail in the operative note." },
      { id: "pancreas", name: "Pancreas", what: "Makes digestive enzymes and the hormones insulin and glucagon." },
      { id: "small", name: "Small intestine", what: "Duodenum, jejunum and ileum: most nutrients are absorbed here." },
      { id: "large", name: "Large intestine", what: "Colon: absorbs water and forms stool.", codingTip: "Crohn's disease and ulcerative colitis are coded by site and complication." },
      { id: "appendix", name: "Appendix", what: "Small pouch at the start of the large intestine." },
    ],
    wordParts: [
      { part: "gastr/o", meaning: "stomach", example: "gastritis: stomach inflammation" },
      { part: "hepat/o", meaning: "liver", example: "hepatomegaly: enlarged liver" },
      { part: "chol/e", meaning: "bile", example: "cholecystitis: gallbladder inflammation" },
      { part: "col/o", meaning: "colon", example: "colonoscopy: looking inside the colon" },
      { part: "-ectomy", meaning: "surgical removal", example: "appendectomy" },
    ],
    conditions: [
      { name: "GERD", plain: "Stomach acid flows back into the oesophagus.", coderNote: "Check whether oesophagitis is documented." },
      { name: "Cholelithiasis", plain: "Gallstones.", coderNote: "With or without cholecystitis, and with or without obstruction." },
      { name: "Appendicitis", plain: "Inflamed appendix.", coderNote: "Perforation, abscess and peritonitis change the code." },
    ],
  },
  {
    key: "endocrine", name: "Endocrine system", organ: "Glands and hormones", color: "#8E4EC6",
    chapter: { range: "E00–E89", title: "Endocrine, nutritional and metabolic diseases" },
    summary: "Glands release hormones into the blood to control growth, energy, blood sugar and more.",
    parts: [
      { id: "pituitary", name: "Pituitary gland", what: "The 'master gland' at the base of the brain, directing other glands." },
      { id: "thyroid", name: "Thyroid", what: "Butterfly-shaped gland in the neck that sets the body's metabolic rate.", codingTip: "Hypothyroidism is very common in risk adjustment charts; look for levothyroxine in the medication list." },
      { id: "adrenal", name: "Adrenal glands", what: "Sit on top of the kidneys; make cortisol and adrenaline." },
      { id: "pancreas-islets", name: "Pancreatic islets", what: "Cell clusters in the pancreas that make insulin.", codingTip: "Diabetes is coded by type, then by every documented complication (kidney, eye, nerve, circulation)." },
      { id: "gonads", name: "Ovaries / testes", what: "Make sex hormones." },
    ],
    wordParts: [
      { part: "-crine", meaning: "to secrete", example: "endocrine: secreting inside" },
      { part: "glyc/o", meaning: "sugar", example: "hyperglycemia: high blood sugar" },
      { part: "thyr/o", meaning: "thyroid", example: "thyroidectomy" },
      { part: "hyper- / hypo-", meaning: "above / below", example: "hypothyroidism: low thyroid activity" },
    ],
    conditions: [
      { name: "Type 2 diabetes", plain: "The body does not use insulin properly.", coderNote: "ICD-10-CM assumes a link between diabetes and many conditions (such as CKD) unless the provider says otherwise; long-term insulin or oral drug use adds a Z code." },
      { name: "Hypothyroidism", plain: "Underactive thyroid.", coderNote: "Supported by medication and monitoring of TSH." },
      { name: "Morbid obesity", plain: "Severe obesity, often BMI 40 or higher.", coderNote: "BMI comes from any clinician, but the obesity diagnosis must come from the provider." },
    ],
  },
  {
    key: "musculoskeletal", name: "Musculoskeletal system", organ: "Bones, joints and muscles", color: "#7C8597",
    chapter: { range: "M00–M99", title: "Diseases of the musculoskeletal system and connective tissue" },
    summary: "206 bones, joints and muscles support the body and let it move. The knee is a good example of how bones, cartilage and ligaments work together.",
    parts: [
      { id: "femur", name: "Femur", what: "Thigh bone, the longest bone in the body.", codingTip: "Fractures need laterality, site, type, and a 7th character for the encounter (initial, subsequent, sequela)." },
      { id: "patella", name: "Patella", what: "Kneecap, protecting the front of the knee joint." },
      { id: "tibia", name: "Tibia", what: "Shin bone, the main weight-bearing bone of the lower leg." },
      { id: "fibula", name: "Fibula", what: "Thin bone on the outside of the lower leg." },
      { id: "meniscus", name: "Menisci", what: "Two C-shaped cartilage cushions inside the knee.", codingTip: "A recent meniscus tear is an injury (S code); a degenerative tear is an M code." },
      { id: "acl", name: "Anterior cruciate ligament", what: "Ligament crossing inside the knee that stops the tibia sliding forward." },
      { id: "cartilage", name: "Articular cartilage", what: "Smooth surface on the bone ends; wears away in osteoarthritis.", codingTip: "Osteoarthritis is coded by type (primary, secondary), site and laterality." },
    ],
    wordParts: [
      { part: "oste/o", meaning: "bone", example: "osteoporosis: porous bone" },
      { part: "arthr/o", meaning: "joint", example: "arthroplasty: joint replacement" },
      { part: "my/o", meaning: "muscle", example: "myalgia: muscle pain" },
      { part: "-desis", meaning: "binding, fusion", example: "arthrodesis: joint fusion" },
    ],
    conditions: [
      { name: "Osteoarthritis", plain: "Wear of joint cartilage causing pain and stiffness.", coderNote: "Laterality is required; bilateral codes exist for some joints." },
      { name: "Rheumatoid arthritis", plain: "Immune system attacks the joints.", coderNote: "A risk adjustment condition; look for disease-modifying drugs." },
      { name: "Osteoporosis", plain: "Bones become thin and fragile.", coderNote: "With a current pathological fracture, a combination code applies." },
    ],
  },
  {
    key: "nervous", name: "Nervous system", organ: "Brain and spinal cord", color: "#2BA39A",
    chapter: { range: "G00–G99", title: "Diseases of the nervous system" },
    summary: "The brain and spinal cord form the central nervous system; nerves carry signals to and from the rest of the body.",
    parts: [
      { id: "frontal", name: "Frontal lobe", what: "Planning, decisions, personality and voluntary movement." },
      { id: "parietal", name: "Parietal lobe", what: "Touch, temperature, pain and sense of position." },
      { id: "temporal", name: "Temporal lobe", what: "Hearing, memory and language understanding." },
      { id: "occipital", name: "Occipital lobe", what: "Vision." },
      { id: "cerebellum", name: "Cerebellum", what: "Balance and coordination." },
      { id: "brainstem", name: "Brainstem", what: "Breathing, heart rate and other automatic functions." },
      { id: "cord", name: "Spinal cord", what: "Main pathway between the brain and the body.", codingTip: "Stroke is in the circulatory chapter (I63), while its after-effects are coded as sequelae (I69)." },
    ],
    wordParts: [
      { part: "neur/o", meaning: "nerve", example: "neuropathy: nerve disease" },
      { part: "encephal/o", meaning: "brain", example: "encephalopathy: brain dysfunction" },
      { part: "-plegia", meaning: "paralysis", example: "hemiplegia: one-sided paralysis" },
      { part: "mening/o", meaning: "membranes", example: "meningitis" },
    ],
    conditions: [
      { name: "Diabetic polyneuropathy", plain: "Nerve damage from diabetes, often in the feet.", coderNote: "Coded with a diabetes combination code, not a separate G code." },
      { name: "Parkinson's disease", plain: "Movement disorder with tremor and stiffness.", coderNote: "A risk adjustment condition; supported by medication and exam findings." },
      { name: "Epilepsy", plain: "Repeated seizures.", coderNote: "Intractable or not, with or without status epilepticus." },
    ],
  },
];

export function findSystem(key: string) { return SYSTEMS.find((s) => s.key === key); }

export const CHAPTER_MAP: { range: string; title: string }[] = [
  { range: "A00–B99", title: "Infectious and parasitic diseases" },
  { range: "C00–D49", title: "Neoplasms" },
  { range: "D50–D89", title: "Blood and immune disorders" },
  { range: "E00–E89", title: "Endocrine, nutritional and metabolic" },
  { range: "F01–F99", title: "Mental and behavioural disorders" },
  { range: "G00–G99", title: "Nervous system" },
  { range: "H00–H59", title: "Eye" },
  { range: "H60–H95", title: "Ear" },
  { range: "I00–I99", title: "Circulatory system" },
  { range: "J00–J99", title: "Respiratory system" },
  { range: "K00–K95", title: "Digestive system" },
  { range: "L00–L99", title: "Skin" },
  { range: "M00–M99", title: "Musculoskeletal system" },
  { range: "N00–N99", title: "Genitourinary system" },
  { range: "O00–O9A", title: "Pregnancy and childbirth" },
  { range: "P00–P96", title: "Perinatal conditions" },
  { range: "Q00–Q99", title: "Congenital anomalies" },
  { range: "R00–R99", title: "Symptoms, signs and abnormal findings" },
  { range: "S00–T88", title: "Injury and poisoning" },
  { range: "V00–Y99", title: "External causes" },
  { range: "Z00–Z99", title: "Factors influencing health status" },
  { range: "U00–U85", title: "Codes for special purposes" },
];
