// agent.js

const API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "nvidia/nemotron-3.5-super-vl:free";

document.querySelector("#send").addEventListener("click", async () => {
  const key = document.querySelector("#key").value.trim();
  const prompt = document.querySelector("#prompt").value;
  const question = document.querySelector("#question").value;
  const output = document.querySelector("#output");

  let chat_output = await chat(prompt, key);
  output.textContent += "\n" + chat_output;
  // start here
});

async function chat(prompt, key) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || response.statusText);
  return data.choices[0].message.content;
}
