const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { messages } = await req.json();
    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "مفتاح الذكاء غير مضبوط في الخادم بعد" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const prompt = "أنت ذكاء تطبيق ProoSync للمهام. جاوب بالعربية البسيطة عن أي سؤال، داخل التطبيق أو خارجه.\n\n"
      + (messages || []).slice(-10).map((m: any) => (m.role === "user" ? "المستخدم: " : "الذكاء: ") + m.content).join("\n");
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const j = await r.json();
    const answer = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("")
      || ("تعذر الجواب: " + (j.error?.message || "خطأ غير معروف"));
    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
