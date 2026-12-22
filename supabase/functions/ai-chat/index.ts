const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { messages, image } = await req.json();
    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "مفتاح الذكاء غير مضبوط في الخادم بعد" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const prompt = "أنت ذكاء تطبيق ProSync للمهام. جاوب مباشرة على السؤال من أول كلمة، لا تعرّف بنفسك ولا ترحّب ولا تقل أنا مساعد، وبالعربية البسيطة وباختصار مفيد، وبدون أي نجوم أو رموز تنسيق مثل **، نص نظيف مرتب بس، داخل التطبيق أو خارجه. إذا أرفق المستخدم صورة، صفها وجاوب عن سؤاله عنها.\n\n"
      + (messages || []).slice(-6).map((m: any) => (m.role === "user" ? "المستخدم: " : "الذكاء: ") + m.content).join("\n");
    const parts: any[] = [{ text: prompt }];
    if (image?.data && image?.mimeType) {
      parts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });
    }
    const models = ["gemini-flash-lite-latest", "gemini-flash-latest"];
    let answer = "";
    for (const model of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { maxOutputTokens: 600, temperature: 0.7 },
        }),
      });
      const j = await r.json();
      answer = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") || "";
      if (answer) break;
      answer = "تعذر الجواب: " + (j.error?.message || "خطأ غير معروف");
    }
    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
