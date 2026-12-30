import type {
  AnalysisResult,
  IncidentDraft,
  IncidentType,
  Severity,
  UrlCheck,
} from "@/lib/ai/schema";
import type { ExtractedUrl } from "@/lib/privacy/prepare";

/**
 * Rule-based analysis used ONLY when the AI is unavailable.
 * It is deliberately cautious: it reports what it matched, never claims a link
 * is malicious unless a reputation service flagged it, and the UI labels the
 * result as "not an AI analysis".
 */

type Lang = "ar" | "en";

/* ───────────── signals ───────────── */

const RE = {
  urgency:
    /خلال\s*\d+\s*(?:ساع\S*|يوم\S*|دقيق\S*)|سيتم\s+\S*(?:يقاف|تعليق|حظر|لغاء)\S*|للإيقاف|للايقاف|للإلغاء|ح[دّ]*ث\s+بياناتك|فور[اً]+|within\s+\d+\s*(?:hours?|days?|minutes?)|will\s+be\s+(?:suspended|blocked|closed|cancell?ed|deactivated)|(?:update|verify|confirm)\s+your\s+(?:account|details|information|identity)|act\s+(?:now|immediately)|immediately|urgent/i,
  credential:
    /كلمة\s+(?:المرور|السر)|رمز\s+التحقق|الرقم\s+السري|رقم\s+البطاقة|\bcvv\b|\botp\b|\bpassword\b|verification\s+code|card\s+number|\bpin\b/i,
  fee: /رسوم|طرد|شحنة|شحنه|\bparcel\b|\bpackage\b|\bdelivery\b|\bcustoms\b|\bfee\b/i,
  clickCue:
    /اضغط|انقر|click\s+(?:here|the\s+link)|tap\s+(?:here|the\s+link)|link\s+below|عبر\s+الرابط|الرابط/i,
  interaction:
    /ضغطت|فتحت\s+(?:ال)?رابط|دخلت\s+(?:على\s+)?(?:ال)?رابط|\bclicked\b|opened\s+(?:the|a)\s+link|\btapped\b/i,
  enteredData:
    /[أا]دخلت|سجلت\s+(?:دخول|بيانات)|[أا]رسلت\s+(?:بيانات|الرمز)|entered\s+my|typed\s+my|sent\s+my|gave\s+(?:them|my)/i,
  hacked:
    /اختراق|مخترق|اخترق|\bhacked\b|\bcompromised\b|taken\s+over|دخول\s+(?:غير|من\s+جهاز)|تسجيل\s+دخول|(?:دخل|دخول)\s+(?:شخص|احد|أحد)|(?:شخص|احد|أحد)\s+دخل|دخل\s+(?:على\s+)?حسابي|unknown\s+(?:device|login)|new\s+device|someone\s+(?:logged|accessed)/i,
  unsolicitedCode:
    /(?:رمز|كود)[^\n.]{0,25}(?:لم|ما)\s+[أا]طلب|(?:وصلني|جاني|جاءني)\s+(?:رمز|كود)|(?:code|otp)[^\n.]{0,30}(?:did\s*not|didn't|never)\s+request/i,
  slowDevice: /بطيء|بطيئ|يعلق|سخون|\bslow\b|\blag(?:gy)?\b|\bfreez\w*|overheat|battery\s+drain/i,
  money: /تحويل|سحب|خصم|\btransfer\b|\bwithdr\w+|\bcharged\b|\bdeducted\b/i,
};

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "goo.gl",
  "ow.ly", "shorturl.at", "tiny.cc", "s.id", "rebrand.ly",
]);
const RISKY_TLDS = /\.(?:xyz|top|click|icu|vip|tk|ml|ga|cf|gq|cc|cfd|sbs|link)$/i;
const BRAND_WORDS =
  /(?:absher|nafath|stc|mobily|zain|rajhi|snb|alahli|riyad|bank|sadad|aramex|smsa|najm|tamara|tabby|gov)/i;

function urlFlags(host: string) {
  const h = host.toLowerCase();
  return {
    shortener: SHORTENERS.has(h),
    riskyTld: RISKY_TLDS.test(h),
    ip: /^\d{1,3}(?:\.\d{1,3}){3}$/.test(h),
    punycode: h.includes("xn--"),
    lookalike: BRAND_WORDS.test(h) && (h.includes("-") || /\d/.test(h)),
  };
}

const detectLang = (t: string): Lang => {
  const ar = (t.match(/[\u0600-\u06FF]/g) ?? []).length;
  const en = (t.match(/[A-Za-z]/g) ?? []).length;
  return ar >= en ? "ar" : "en";
};

const first = (re: RegExp, text: string): string | null => {
  const m = text.match(re);
  return m ? m[0].slice(0, 150) : null;
};

/* ───────────── incident templates ───────────── */

type Copy = Pick<
  IncidentDraft,
  "title" | "summary" | "explanation" | "immediate_actions" | "recommendations" | "affected_assets"
>;

const A = (order: number, action: string, why: string) => ({ order, action, why });

function copyFor(type: IncidentType, lang: Lang): Copy {
  const ar = lang === "ar";
  switch (type) {
    case "phishing":
      return ar
        ? {
            title: "رسالة تحمل مؤشرات تصيّد",
            summary: "الرسالة تجمع أنماطًا شائعة في الاحتيال، ولم يُتحقق من مصدرها.",
            explanation:
              "هذا تقييم مبدئي بالقواعد وليس تحليلًا بالذكاء الاصطناعي. رُصدت مؤشرات مثل الاستعجال أو طلب بيانات أو رابط مريب. لا يمكن الجزم بمصدر الرسالة من نصها فقط.",
            affected_assets: [],
            immediate_actions: [
              A(1, "لا تضغط الرابط ولا ترد على الرسالة.", "الرد أو الضغط قد يؤكد للمحتال أن رقمك فعّال."),
              A(2, "تحقق من الأمر عبر التطبيق الرسمي أو الرقم المطبوع على البطاقة أو الموقع الرسمي.", "المصدر الرسمي هو الطريقة الآمنة لمعرفة إن كان هناك أمر حقيقي."),
              A(3, "أبلغ الجهة المنتحَلة عبر قناتها الرسمية ثم احذف الرسالة.", "ليتمكنوا من حجب الرابط وتنبيه العملاء."),
            ],
            recommendations: ["لا تدخل بياناتك من رابط وصلك برسالة، وافتح التطبيق الرسمي بنفسك."],
          }
        : {
            title: "Message with phishing indicators",
            summary: "The message combines patterns common in scams; its sender was not verified.",
            explanation:
              "This is a basic rule-based check, not an AI analysis. Indicators such as urgency, requests for data or a suspicious link were found. The sender cannot be confirmed from the text alone.",
            affected_assets: [],
            immediate_actions: [
              A(1, "Do not click the link or reply to the message.", "Replying or clicking can confirm to scammers that your number is active."),
              A(2, "Verify through the official app, the number printed on your card, or the official website.", "Official channels are the safe way to learn whether something is really wrong."),
              A(3, "Report it to the impersonated organization through its official channel, then delete it.", "They can block the link and warn other customers."),
            ],
            recommendations: ["Never enter details from a link you received in a message; open the official app yourself."],
          };
    case "data_breach":
      return ar
        ? {
            title: "بياناتك قد تكون وصلت لجهة غير موثوقة",
            summary: "ذكرتَ أنك أدخلت بيانات بعد التفاعل مع رابط أو رسالة.",
            explanation:
              "تقييم مبدئي بالقواعد: إدخال بيانات في صفحة وصلت عبر رسالة غير موثوقة قد يعني أنها سُجّلت لدى طرف آخر. لا يوجد دليل هنا على استخدامها حتى الآن.",
            affected_assets: ["البيانات التي أدخلتها (حسب ما ذكرت)"],
            immediate_actions: [
              A(1, "غيّر كلمات المرور المتأثرة من جهاز موثوق، وفعّل التحقق متعدد العوامل.", "لإبطال أي بيانات دخول قد تكون سُجّلت."),
              A(2, "إن كانت البيانات بنكية، تواصل مع البنك عبر قناته الرسمية لإيقاف البطاقة أو مراجعة العمليات.", "البنك وحده يستطيع تجميد الحساب ومراجعة العمليات."),
              A(3, "راجع نشاط الحساب وسجل الدخول بحثًا عن أي شيء لم تفعله.", "لاكتشاف أي استخدام غير مصرح به مبكرًا."),
            ],
            recommendations: ["استخدم كلمة مرور مختلفة لكل حساب، وفعّل تنبيهات العمليات."],
          }
        : {
            title: "Your data may have reached an untrusted party",
            summary: "You mentioned entering details after interacting with a link or message.",
            explanation:
              "Basic rule-based check: entering details on a page reached from an untrusted message may mean they were recorded by someone else. There is no evidence here that they were used yet.",
            affected_assets: ["The details you entered (as you described)"],
            immediate_actions: [
              A(1, "Change the affected passwords from a trusted device and turn on multi-factor authentication.", "To invalidate any credentials that may have been captured."),
              A(2, "If the data was banking data, contact the bank through its official channel to block the card or review transactions.", "Only the bank can freeze the account and review transactions."),
              A(3, "Review account activity and login history for anything you did not do.", "To catch unauthorized use early."),
            ],
            recommendations: ["Use a different password for each account and turn on transaction alerts."],
          };
    case "account_compromise":
      return ar
        ? {
            title: "احتمال دخول غير مصرح به إلى حساب",
            summary: "ذكرتَ مؤشرات على اختراق حساب أو دخول غير معروف.",
            explanation:
              "تقييم مبدئي بالقواعد اعتمادًا على ما كتبته. لا نملك دليلًا تقنيًا على نجاح الدخول، لكن المؤشرات تستدعي التصرف السريع.",
            affected_assets: ["الحساب المذكور (غير محدد في النص)"],
            immediate_actions: [
              A(1, "غيّر كلمة مرور الحساب من جهاز موثوق، وأنهِ كل الجلسات النشطة.", "لطرد أي طرف آخر قد يكون داخل الحساب."),
              A(2, "فعّل التحقق متعدد العوامل وراجع بريد الاسترداد ورقم الجوال المرتبطين.", "لمنع إعادة الدخول وتغيير بيانات الاسترداد."),
              A(3, "لا تشارك أي رمز وصلك، وبلّغ المنصة عبر مركز المساعدة الرسمي.", "الرموز تُستخدم لإكمال الاستيلاء على الحساب."),
            ],
            recommendations: ["راجع الحسابات الأخرى التي تستخدم نفس كلمة المرور وغيّرها."],
          }
        : {
            title: "Possible unauthorized access to an account",
            summary: "You described signs of a hacked account or an unknown login.",
            explanation:
              "Basic rule-based check based on what you wrote. We have no technical evidence that the login succeeded, but the signs call for quick action.",
            affected_assets: ["The account you mentioned (not specified in the text)"],
            immediate_actions: [
              A(1, "Change the account password from a trusted device and sign out of all active sessions.", "To remove anyone else who may be inside the account."),
              A(2, "Turn on multi-factor authentication and review the recovery email and phone number.", "To stop re-entry and recovery-detail changes."),
              A(3, "Do not share any code you receive, and report it through the platform's official help center.", "Codes are used to complete account takeovers."),
            ],
            recommendations: ["Check other accounts that use the same password and change them."],
          };
    case "malware":
      return ar
        ? {
            title: "احتمال برمجية خبيثة بعد فتح رابط",
            summary: "تفاعلتَ مع رابط ثم لاحظت تغيرًا على الجهاز.",
            explanation:
              "تقييم مبدئي بالقواعد: بطء الجهاز بعد فتح رابط قد يكون صدفة وقد يدل على برمجية. لا يمكن الجزم دون فحص الجهاز.",
            affected_assets: ["الجهاز الذي فتحت منه الرابط"],
            immediate_actions: [
              A(1, "افصل الجهاز عن الإنترنت مؤقتًا، ولا تدخل بيانات حساسة منه.", "لتقليل أي تسريب محتمل."),
              A(2, "افحص الجهاز بأداة حماية موثوقة وحذف أي تطبيق لا تعرفه.", "للتحقق من وجود برمجية فعلًا."),
              A(3, "غيّر كلمات المرور المهمة من جهاز آخر موثوق.", "في حال كانت البيانات مسجّلة على الجهاز."),
            ],
            recommendations: ["حدّث نظام الجهاز، ولا تثبت تطبيقات من خارج المتجر الرسمي."],
          }
        : {
            title: "Possible malware after opening a link",
            summary: "You interacted with a link and then noticed a change on the device.",
            explanation:
              "Basic rule-based check: a slow device after opening a link may be a coincidence or a sign of malware. It cannot be confirmed without scanning the device.",
            affected_assets: ["The device the link was opened on"],
            immediate_actions: [
              A(1, "Temporarily disconnect the device from the internet and avoid entering sensitive data on it.", "To limit any possible leak."),
              A(2, "Scan the device with a reputable security tool and remove any app you do not recognize.", "To check whether something is really installed."),
              A(3, "Change important passwords from a different trusted device.", "In case credentials were captured on this device."),
            ],
            recommendations: ["Keep the system updated and install apps only from the official store."],
          };
    default:
      return ar
        ? {
            title: "نشاط مشبوه يحتاج تحققًا",
            summary: "وصلك رمز أو تنبيه لم تطلبه.",
            explanation:
              "تقييم مبدئي بالقواعد: وصول رمز تحقق غير مطلوب قد يعني أن أحدًا يحاول الدخول إلى حسابك. لا يوجد دليل على نجاحه.",
            affected_assets: ["الحساب المرتبط برقمك أو بريدك"],
            immediate_actions: [
              A(1, "لا تشارك الرمز مع أحد ولا تدخله في أي صفحة.", "الرمز هو المفتاح الأخير لإتمام الدخول."),
              A(2, "غيّر كلمة مرور الحساب من جهاز موثوق، وفعّل التحقق متعدد العوامل.", "لإغلاق الباب أمام من يحاول الدخول."),
              A(3, "راجع سجل الدخول والأجهزة المتصلة بالحساب.", "لمعرفة إن كانت هناك محاولات حقيقية."),
            ],
            recommendations: ["استخدم كلمة مرور فريدة للحساب، وفعّل تنبيهات تسجيل الدخول."],
          }
        : {
            title: "Suspicious activity that needs checking",
            summary: "You received a code or alert you did not request.",
            explanation:
              "Basic rule-based check: an unrequested verification code may mean someone is trying to access your account. There is no evidence that it succeeded.",
            affected_assets: ["The account tied to your number or email"],
            immediate_actions: [
              A(1, "Do not share the code with anyone or enter it on any page.", "The code is the last key to completing a login."),
              A(2, "Change the account password from a trusted device and turn on multi-factor authentication.", "To shut the door on whoever is trying."),
              A(3, "Review login history and connected devices.", "To see whether real attempts were made."),
            ],
            recommendations: ["Use a unique password for the account and turn on login alerts."],
          };
  }
}

/* ───────────── main ───────────── */

const SEV_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function runFallback(
  text: string,
  urls: ExtractedUrl[],
  urlChecks: UrlCheck[]
): AnalysisResult {
  const lang = detectLang(text);
  const ar = lang === "ar";

  const urgency = first(RE.urgency, text);
  const credential = first(RE.credential, text);
  const fee = first(RE.fee, text);
  const clickCue = first(RE.clickCue, text);
  const interaction = first(RE.interaction, text);
  const entered = first(RE.enteredData, text);
  const hacked = first(RE.hacked, text);
  const unsolicited = first(RE.unsolicitedCode, text);
  const slow = first(RE.slowDevice, text);
  const money = first(RE.money, text);

  const flagged = urlChecks.some((c) => c.status === "flagged");
  const urlSigns: { sign: string; evidence: string | null }[] = [];
  let urlScore = 0;
  for (const u of urls) {
    const f = urlFlags(u.host);
    if (f.shortener) { urlScore++; urlSigns.push({ sign: ar ? "رابط مختصر يخفي الوجهة الحقيقية" : "Shortened link hides the real destination", evidence: u.defanged }); }
    if (f.riskyTld) { urlScore++; urlSigns.push({ sign: ar ? "نطاق بامتداد يكثر استخدامه في الروابط المشبوهة" : "Domain extension often used in suspicious links", evidence: u.defanged }); }
    if (f.ip) { urlScore++; urlSigns.push({ sign: ar ? "رابط بعنوان رقمي بدل اسم موقع" : "Link uses a numeric address instead of a site name", evidence: u.defanged }); }
    if (f.punycode) { urlScore++; urlSigns.push({ sign: ar ? "نطاق بحروف مموّهة (قد يحاكي موقعًا معروفًا)" : "Domain with disguised characters (may imitate a known site)", evidence: u.defanged }); }
    if (f.lookalike) { urlScore++; urlSigns.push({ sign: ar ? "اسم نطاق يشبه جهة معروفة مع شرطات أو أرقام (نمط مشبوه)" : "Domain resembles a known organization with hyphens or digits (suspicious pattern)", evidence: u.defanged }); }
  }
  if (flagged) {
    urlSigns.unshift({ sign: ar ? "رابط أبلغت عنه خدمة سمعة الروابط كضار" : "Link reported as harmful by a reputation service", evidence: null });
  }

  /* message score */
  const score =
    (urgency ? 2 : 0) +
    (credential ? 2 : 0) +
    (fee && (clickCue || urls.length) ? 2 : 0) +
    (clickCue && urls.length ? 1 : 0) +
    (interaction && urls.length ? 1 : 0) +
    Math.min(urlScore, 2) +
    (flagged ? 4 : 0);

  const incidents: IncidentDraft[] = [];
  const add = (
    type: IncidentType,
    severity: Severity,
    priority: IncidentDraft["priority"],
    certainty: IncidentDraft["certainty"],
    signs: { sign: string; evidence: string | null }[]
  ) => {
    if (incidents.some((i) => i.type === type)) return;
    const c = copyFor(type, lang);
    incidents.push({
      ref: `i${incidents.length + 1}`,
      type,
      severity,
      priority,
      confidence: "low",
      certainty,
      ...c,
      warning_signs: signs.slice(0, 8),
      related_to: [],
      relation_note: null,
    });
  };

  const sign = (arText: string, enText: string, ev: string | null) => ({
    sign: ar ? arText : enText,
    evidence: ev,
  });

  const acted = Boolean(interaction && (entered || credential));

  if (score >= 3) {
    const strong = flagged || score >= 5 || Boolean(credential && urlScore > 0);
    add("phishing", strong ? "high" : "medium", strong ? "high" : "normal", strong ? "likely" : "uncertain", [
      ...(urgency ? [sign("لغة استعجال أو تهديد بإيقاف خدمة", "Urgent or threatening language", urgency)] : []),
      ...(credential ? [sign("ذكر بيانات حساسة أو رمز تحقق", "Mentions sensitive details or a verification code", credential)] : []),
      ...(fee ? [sign("طلب رسوم أو ذكر شحنة", "Mentions fees or a parcel", fee)] : []),
      ...urlSigns,
    ]);
  }

  if (interaction && entered) {
    add("data_breach", "high", "urgent", "likely", [
      sign("تفاعلت مع رابط ثم أدخلت بيانات", "You interacted with a link and then entered details", entered),
    ]);
  } else if (interaction && !acted) {
    add("malware", slow ? "medium" : "low", slow ? "high" : "normal", "uncertain", [
      sign("فتح رابط غير معروف", "Opened an unknown link", interaction),
      ...(slow ? [sign("تغير على أداء الجهاز", "Change in device performance", slow)] : []),
    ]);
  }

  if (hacked) {
    add("account_compromise", money ? "critical" : "high", "urgent", "likely", [
      sign("إشارة إلى اختراق أو دخول غير معروف", "Mentions a hack or an unknown login", hacked),
      ...(money ? [sign("ذكر عملية مالية", "Mentions a financial transaction", money)] : []),
    ]);
  }

  if (unsolicited) {
    if (acted || hacked) {
      add("account_compromise", "critical", "urgent", "likely", [
        sign("رمز تحقق وصل دون طلب", "Verification code received without a request", unsolicited),
      ]);
    } else {
      add("suspicious_activity", "medium", "high", "uncertain", [
        sign("رمز تحقق وصل دون طلب", "Verification code received without a request", unsolicited),
      ]);
    }
  }

  /* order and link */
  incidents.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  incidents.forEach((inc, i) => (inc.ref = `i${i + 1}`));
  const byType = (t: IncidentType) => incidents.find((i) => i.type === t);
  const chain = (["phishing", "data_breach", "account_compromise"] as const)
    .map(byType)
    .filter((i): i is IncidentDraft => Boolean(i));
  for (let i = 1; i < chain.length; i++) {
    const note = ar ? "الحدثان يبدوان مرتبطين بتسلسل واحد." : "These events appear to belong to one sequence.";
    chain[i].related_to.push(chain[i - 1].ref);
    chain[i].relation_note = note;
    chain[i - 1].related_to.push(chain[i].ref);
  }

  const none = incidents.length === 0;
  return {
    input_kind: interaction || entered || hacked || unsolicited ? (urls.length || score >= 3 ? "both" : "incident_description") : "suspicious_message",
    language: lang,
    needs_more_info: none || incidents.every((i) => i.certainty === "uncertain"),
    clarifying_questions: none
      ? [
          ar
            ? "ماذا لاحظت بالضبط؟ وهل ضغطت على رابط أو أدخلت بيانات أو وصلك رمز لم تطلبه؟"
            : "What exactly did you notice? Did you click a link, enter details, or receive a code you did not request?",
        ]
      : [],
    incidents: incidents.slice(0, 4),
  };
}
