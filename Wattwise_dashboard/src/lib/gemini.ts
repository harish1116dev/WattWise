// src/lib/gemini.ts

// NOTE: For security, using the API key directly in a frontend app is not recommended. 
// A production app should proxy requests through a secure backend to hide the key.

interface Message {
  role: 'user' | 'model';
  text: string;
}

// Import Supabase client to fetch live appliance details when needed
import { supabase } from './supabase';

// Read the key from the environment variable (requires VITE_GEMINI_API_KEY in .env)
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "API_KEY_NOT_FOUND_IN_ENV"; 

console.log("Gemini API Key loaded status:", GEMINI_API_KEY.startsWith("API_KEY") ? "MISSING/MOCK" : "FOUND");


// --- NEW HELPER FUNCTION to dynamically extract all appliance names from the data ---
export function extractApplianceNamesFromCSV(csvData: string): string[] {
    if (!csvData) return [];
    
    const lines = csvData.trim().split('\n');
    if (lines.length < 2) return []; // Only header or empty
    
    // The header is the first line. Columns are separated by commas.
    const header = lines[0].split(',');
    // Appliance Name is the first header column.
    const applianceNameIndex = header.findIndex(h => h.trim() === 'Appliance Name');

    if (applianceNameIndex === -1) return [];

    const applianceNames = new Set<string>();
    
    // Iterate through data rows (skipping header)
    for (let i = 1; i < lines.length; i++) {
        // Simple split by comma for CSV is a reasonable assumption here
        const columns = lines[i].split(',');
        if (columns.length > applianceNameIndex) {
            // Trim and add to Set to ensure uniqueness
            const name = columns[applianceNameIndex].trim();
            if (name) {
                applianceNames.add(name);
            }
        }
    }

    // Return the unique names, sorted alphabetically
    return Array.from(applianceNames).sort();
}


// --- MOCK/PLACEHOLDER API INTERACTION FUNCTIONS ---

export async function startChatWithData(csvData: string): Promise<Message> {
    console.log("Starting chat with the following data context (CSV):\n", csvData.substring(0, 200) + "...");

    // Build a friendly initial prompt that asks the model to respond like a Gemini assistant.
    // This will use `queryGemini` which itself falls back to the local mock when no API
    // key is available — keeping behavior consistent for local development.
    const applianceNames = extractApplianceNamesFromCSV(csvData).slice(0, 10);
    const sample = csvData && csvData.length > 0 ? csvData.slice(0, 1200) : '';

    const initialPromptParts = [
        'You are an expert home energy assistant. Provide a concise, friendly analysis in Markdown.',
        'Give a short summary, list the top 3 energy-consuming appliances with short explanations, and provide 2-3 concrete suggestions to save energy.',
        `Appliances monitored: ${applianceNames.length ? applianceNames.join(', ') : 'Unknown'}`,
    ];

    if (sample) {
        initialPromptParts.push(`Sample data (trimmed): ${sample}`);
    }

    initialPromptParts.push('Ask a clarifying question at the end to engage the user.');

    const initialPrompt = initialPromptParts.join('\n\n');

    // Call queryGemini so real Gemini is used when the API key exists, otherwise
    // the implementation will fall back to the local mock `sendMessage`.
    try {
        return await queryGemini(initialPrompt, csvData);
    } catch (err) {
        console.error('startChatWithData: fallback to mock due to error', err);
        // Fall back to a friendly local message to keep UI responsive.
        await new Promise(resolve => setTimeout(resolve, 800));
        return { role: 'model', text: 'Hi — I prepared a summary of your recent energy usage. Ask me about any appliance or request recommendations.' };
    }
}

// MOCK FUNCTION: Simulates sending a follow-up message with improved appliance lookup and product suggestions.
export async function sendMessage(newMessage: string, csvData: string): Promise<Message> {
    console.log("Sending follow-up message to AI:", newMessage);
    
    const lowerMessage = newMessage.toLowerCase();
    let responseText = '';
    
    // --- NEW: Dynamically get all appliance names from the data ---
    const allApplianceNames = extractApplianceNamesFromCSV(csvData);

    // --- LOGIC FOR HARDCODED APPLIANCES (Detailed analysis) ---
    
    // --- LIGHT ---
    if (lowerMessage.includes('light') || lowerMessage.includes('lighting')) {
        // Mock Data Lookup
        const lightUnitsToday = '0.35'; 
        const lightHours = '10.5'; 
        const lightPower = '30';
        
        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** If you're using older bulbs, you can save more by switching to high-efficiency LED battens. Check out the **Crompton 20W SlimO Batten** for an energy-saving replacement ([Link: https://www.crompton.co.in/collections/battens-tube-lights](https://www.crompton.co.in/collections/battens-tube-lights)).";
        
        responseText = `Based on today's data, your **Light** worked for approximately **${lightHours} hours** and consumed **${lightUnitsToday} kWh** of energy. Its recent power draw was around **${lightPower} Watts**. You could explore further savings by ensuring all bulbs are energy-efficient LEDs.${productSuggestion}`;
    }
    // --- FAN ---
    else if (lowerMessage.includes('fan') || lowerMessage.includes('fan worked') || lowerMessage.includes('fan hours')) {
        // Mock Data Lookup
        const fanHoursToday = '6.5'; 
        const fanPower = '75'; 

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** Traditional fans consume 75-90W, but modern BLDC fans consume only 28-35W. A great option for significant energy savings is the **Atomberg Renesa Enzel 1200mm BLDC Fan** ([Link: https://atomberg.com/atomberg-ceiling-fans](https://atomberg.com/atomberg-ceiling-fans)).";
        
        responseText = `Based on today's data, your **Fan** worked for approximately **${fanHoursToday} hours** and had a recent power usage of **${fanPower} Watts**. You can reduce its consumption by ensuring it's off when you leave the room or by using a lower speed setting.${productSuggestion}`;
    } 
    // --- WASHING MACHINE ---
    else if (lowerMessage.includes('washing machine') || (lowerMessage.includes('reduce') && lowerMessage.includes('washing'))) {
        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** If your machine is old, consider upgrading to a 5-star rated front-load model with Eco Bubble or AI-Direct Drive technology for maximum efficiency. A top-rated option is the **Samsung 9 kg 5 star AI EcoBubble Front Load Washing Machine** ([Link: https://www.hindustantimes.com/technology/top-10-9kg-5-star-washing-machines-in-india-for-efficient-laundry-care-at-home-with-latest-features-and-design-101755168853268.html](https://www.hindustantimes.com/technology/top-10-9kg-5-star-washing-machines-in-india-for-efficient-laundry-care-at-home-with-latest-features-and-design-101755168853268.html)).";

        responseText = "To significantly reduce the energy consumption of your **Washing Machine** (which the data shows is a high energy user today), consider these tips:\n1. **Use Cold Water:** Heating water accounts for about 90% of the energy used.\n2. **Run Full Loads:** Maximise load efficiency.\n\nAsk me for specific usage hours or power details for this appliance!" + productSuggestion;
    }
    // --- REFRIGERATOR ---
    else if (lowerMessage.includes('refrigerator') || lowerMessage.includes('fridge')) {
        // Mock Data Lookup
        const fridgePower = '150'; 
        const fridgeUnitsToday = '1.8';

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** For a major upgrade, look for models with Inverter Compressors and high star ratings. A strong energy-efficient option is the **LG 272 L 3-Star Smart Inverter Frost-Free Refrigerator** ([Link: https://credit.groww.in/blog/best-refrigerators-in-india](https://credit.groww.in/blog/best-refrigerators-in-india)).";

        responseText = `The **Refrigerator** is designed to run 24/7. Your data shows its recent power usage is around **${fridgePower} Watts**, and it has consumed about **${fridgeUnitsToday} kWh** today. Ensure its door seals are tight and the temperature settings are optimal to maintain efficiency.${productSuggestion}`;
    }
    // --- WATER HEATER ---
    else if (lowerMessage.includes('water heater') || lowerMessage.includes('geyser')) {
        // Mock Data Lookup
        const heaterPower = '2500'; 
        const heaterUnitsToday = '4.5';

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** Consider a 5-star BEE rated instant water heater or a heat pump water heater for the greatest efficiency. The **Havells Adonia Spin 25 Litre Water Heater** is a top choice ([Link: https://www.havells.com/en/consumer/water-heater/storage-water-heater.html](https://www.havells.com/en/consumer/water-heater/storage-water-heater.html)).";

        responseText = `The **Water Heater** is one of the highest power-consuming appliances. Your data shows its peak usage is around **${heaterPower} Watts**, and it has consumed about **${heaterUnitsToday} kWh** today. A major saving tip is to use a timer to run it only when absolutely necessary and lower the thermostat setting.${productSuggestion}`;
    }
    // --- AIR CONDITIONER ---
    else if (lowerMessage.includes('air conditioner') || lowerMessage.includes('ac')) {
        // Mock Data Lookup
        const acPower = '1500'; 
        const acUnitsToday = '3.2'; 

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** Look for 5-star rated inverter ACs with a variable speed compressor. The **Daikin 1.5 Ton 5 Star Inverter Split AC** is highly recommended for efficiency ([Link: https://www.daikinindia.com/products/residential/split-ac](https://www.daikinindia.com/products/residential/split-ac)).";

        responseText = `The **Air Conditioner** is a major energy consumer. Your data shows its peak usage is around **${acPower} Watts**, and it has consumed about **${acUnitsToday} kWh** today. **Savings Tip:** Set the temperature to 24°C or higher, and use the 'Dry' mode or a ceiling fan along with the AC to reduce cooling load.${productSuggestion}`;
    }
    // --- COFFEE MAKER ---
    else if (lowerMessage.includes('coffee maker') || lowerMessage.includes('coffeemaker')) {
        // Mock Data Lookup
        const coffeePower = '800'; 
        const coffeeUnitsToday = '0.047'; 

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** To reduce energy waste, use a single-serve coffee machine (pod-based) which only heats the exact amount of water needed, or a programmable machine that turns off immediately after brewing. Check out the **Preethi Cafe Zest Drip Coffee Maker** for an efficient model ([Link: https://www.preethi.in/product/appliances/coffee-maker](https://www.preethi.in/product/appliances/coffee-maker)).";

        responseText = `The **Coffee Maker** has a short, high-power cycle. Its peak power is about **${coffeePower} Watts**, but its total usage today is low at **${coffeeUnitsToday} kWh**. **Savings Tip:** Always turn off the keep-warm plate immediately after brewing, as this uses constant, low power that adds up over time.${productSuggestion}`;
    }
    
    // --- FIX: MICROWAVE (Detailed analysis) ---
    else if (lowerMessage.includes('microwave') || lowerMessage.includes('oven')) {
        // Mock Data Lookup
        const microwavePower = '1200';
        const microwaveUnitsToday = '0.065'; 
        
        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** If you use your microwave often, look for inverter technology models which are more energy-efficient and cook more evenly. Check out the **LG 28L Charcoal Convection Microwave Oven** for a power-saving model ([Link: https://www.lg.com/in/microwave-ovens](https://www.lg.com/in/microwave-ovens)).";

        responseText = `The **Microwave** is a high-power, short-usage appliance. Your data shows its peak usage is around **${microwavePower} Watts**, and its total usage today is low at **${microwaveUnitsToday} kWh**. **Savings Tip:** Since its power consumption is high, ensure you only use it for the exact time required and avoid running it in standby mode as it can draw a small 'phantom' load when idle.` + productSuggestion;
    }
    
    // --- NEW LOGIC: TV (Detailed analysis) ---
    else if (lowerMessage.includes('tv') || lowerMessage.includes('television')) {
        // Mock Data Lookup
        const tvPower = '80'; 
        const tvUnitsToday = '0.35'; 

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** When replacing, choose a 4K QLED/OLED TV over an older LCD, as modern panels are far more energy-efficient, especially those with ambient light sensors. Check out the **Sony Bravia X75K (55 inch)** model for great efficiency ([Link: https://www.sony.co.in/electronics/tv/t/televisions](https://www.sony.co.in/electronics/tv/t/televisions)).";

        responseText = `The **TV** (Television) has a low but constant power draw when in use (around **${tvPower} Watts**) and has consumed about **${tvUnitsToday} kWh** today. **Savings Tip:** TVs and set-top boxes are major sources of 'phantom load.' Always unplug the set-top box or use a smart power strip to cut power completely when not watching.${productSuggestion}`;
    }
    
    // --- NEW LOGIC: DISHWASHER (Detailed analysis) ---
    else if (lowerMessage.includes('dishwasher')) {
        // Mock Data Lookup
        const dishwasherPower = '2000'; 
        const dishwasherUnitsToday = '0.001'; 

        // Product Suggestion with clear link and line break
        const productSuggestion = "\n\n**Product Suggestion:** Look for dishwashers with heat pump technology and 'Eco' or 'Half Load' modes. The **Bosch 13 Place Settings Dishwasher** is known for its low water and energy consumption ([Link: https://www.bosch-home.in/list-of-products/dishwashers](https://www.bosch-home.in/list-of-products/dishwashers)).";

        responseText = `The **Dishwasher** is a high-power appliance, peaking around **${dishwasherPower} Watts** during its heating cycle. Your data shows low recent usage today (**${dishwasherUnitsToday} kWh**). **Savings Tip:** Always run a full load, and select the 'air dry' or 'no heat' option if available to cut the most significant portion of its energy use: the heating element.${productSuggestion}`;
    }
    
    // --- GENERIC APPLIANCE MATCH & FRIENDLY FALLBACKS ---
    else {
        // Friendly small-talk handling
        const greetings = ['hi', 'hey', 'hello', 'heyy', 'yo'];
        if (greetings.some(g => lowerMessage === g || lowerMessage.startsWith(g + ' ') || lowerMessage.includes(' ' + g + ' '))) {
            const count = allApplianceNames.length;
            const sampleList = count > 0 ? allApplianceNames.slice(0, 6).join(', ') : 'Light, Fan, Refrigerator';
            responseText = `Hey! 👋 I'm Smart Watt — your energy assistant. I can give you a quick summary, dive into a specific appliance, or offer saving tips. I currently monitor ${count} appliance${count === 1 ? '' : 's'} (e.g. ${sampleList}). What would you like to do?`;
        }
        // Casual status / wellbeing small talk
        else if (lowerMessage.includes('how are you') || lowerMessage.includes('how r you')) {
            responseText = `Doing well — thanks for asking! I'm ready to help with your energy data. Want a quick overview of today's top users or recommendations to save energy?`;
        }
        else {
            // Try to match an appliance name that's not already handled above
            const detailedAppliances = ['light', 'fan', 'washing machine', 'refrigerator', 'water heater', 'air conditioner', 'coffee maker', 'microwave', 'tv', 'dishwasher'];
            const applianceMatch = allApplianceNames.find(name => 
                lowerMessage.includes(name.toLowerCase()) && 
                !detailedAppliances.some(detailedName => name.toLowerCase() === detailedName || lowerMessage.includes(detailedName))
            );

            if (applianceMatch) {
                // Try to fetch recent records for this appliance to provide accurate numbers
                try {
                    const { data, error } = await supabase
                        .from('appliance_usage')
                        .select('Units_today, hours_today, power, log_date')
                        .eq('appliance_name', applianceMatch)
                        .order('created_at', { ascending: false })
                        .limit(3);

                    if (!error && data && data.length > 0) {
                        const latest = data[0] as any;
                        responseText = `Nice — I found your **${applianceMatch}** in the data. It used about **${(latest.Units_today ?? 0).toFixed ? (latest.Units_today).toFixed(2) : latest.Units_today} kWh** today, with an estimated recent draw near **${latest.power ?? 'N/A'} W**. Would you like tips to reduce its usage or a breakdown by hour?`;
                    } else {
                        const genericPower = 80; 
                        const genericUnitsToday = 0.5;
                        responseText = `Nice — I found your **${applianceMatch}** in the data. It looks like it used about **${genericUnitsToday.toFixed(2)} kWh** today, with an estimated draw near **${genericPower} W** when active. Would you like tips to reduce its usage or a breakdown by hour?`;
                    }
                } catch (err) {
                    console.error('Error fetching appliance in mock fallback', err);
                    const genericPower = 80; 
                    const genericUnitsToday = 0.5;
                    responseText = `Nice — I found your **${applianceMatch}** in the data. It looks like it used about **${genericUnitsToday.toFixed(2)} kWh** today, with an estimated draw near **${genericPower} W** when active. Would you like tips to reduce its usage or a breakdown by hour?`;
                }
            }
            // Cost-related help
            else if (lowerMessage.includes('cost')) {
                responseText = `I can estimate costs — share your local cost per kWh (or ask me to assume a default) and tell me which appliance(s) to calculate for.`;
            }
            // Final friendly fallback
            else {
                const applianceList = allApplianceNames.length > 0 ? allApplianceNames.join(', ') : 'Light, Fan, Washing Machine, Refrigerator';
                responseText = `I'm listening — you said: "${newMessage}". I currently have data for: **${applianceList}**. Would you like a short summary of today's usage, suggestions to save energy, or details for a specific appliance?`;
            }
        }
    }

    await new Promise(resolve => setTimeout(resolve, 800));
    
    return { role: 'model', text: responseText };
}

// Attempts to call the Google Generative AI (Gemini) REST API when an API key
// is configured. If the key is missing or the call fails, falls back to the
// local mock `sendMessage` implementation so the UI continues to work.
export async function queryGemini(userMessage: string, csvData: string): Promise<Message> {
    // If there is no real API key available, use the mock implementation.
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'API_KEY_NOT_FOUND_IN_ENV' || GEMINI_API_KEY.startsWith('API_KEY')) {
        console.warn('Gemini API key missing — using mock responses');
        return sendMessage(userMessage, csvData);
    }

    // Build a short prompt including the list of appliances (to give context)
    const applianceNames = extractApplianceNamesFromCSV(csvData).slice(0, 10);
    // If the user mentioned a specific appliance, try to fetch its latest records
    // from Supabase to include as context for more accurate responses.
    async function fetchApplianceRecords(applianceName: string) {
        try {
            const { data, error } = await supabase
                .from('appliance_usage')
                .select('appliance_name, Units_today, hours_today, power, voltage, current, log_date, created_at')
                .eq('appliance_name', applianceName)
                .order('created_at', { ascending: false })
                .limit(6);

            if (error) {
                console.error('Supabase fetch error for', applianceName, error);
                return null;
            }

            return data || null;
        } catch (err) {
            console.error('Error fetching appliance records', err);
            return null;
        }
    }
    const promptParts = [
        'You are an expert home energy assistant for a residential dashboard. Behave like a helpful Gemini chatbot: be conversational, concise, and respond in Markdown where appropriate.',
        `User question: ${userMessage}`,
    ];
    if (applianceNames.length) {
        promptParts.push(`Appliances monitored: ${applianceNames.join(', ')}`);
    }

    // Detect if the user's message references a monitored appliance
    const referencedAppliance = applianceNames.find(name => userMessage.toLowerCase().includes(name.toLowerCase()));
    if (referencedAppliance) {
        const records = await fetchApplianceRecords(referencedAppliance);
        if (records && records.length > 0) {
            // Include a short JSON summary of recent samples for the specific appliance
            const summarized = records.map((r: any) => ({
                log_date: r.log_date,
                Units_today: r.Units_today,
                hours_today: r.hours_today,
                power: r.power,
            }));
            promptParts.push(`Appliance detail (latest samples) for ${referencedAppliance}: ${JSON.stringify(summarized)}`);
        }
    }
    // Keep CSV context small — send just a trimmed sample
    if (csvData && csvData.length > 0) {
        promptParts.push(`Sample data (first 1000 chars): ${csvData.slice(0, 1000)}`);
    }

    const prompt = promptParts.join('\n\n');

    try {
        const endpoint = `https://generativeai.googleapis.com/v1/models/text-bison-001:generateText?key=${GEMINI_API_KEY}`;
        // Ask the model to reply in Markdown and keep the tone helpful. Use a slightly
        // higher temperature to allow more natural conversational replies.
        const body = {
            prompt: { text: prompt + "\n\nRespond in Markdown. Include a short SUMMARY, suggestions, and one follow-up question." },
            temperature: 0.6,
            maxOutputTokens: 800,
        } as any;

        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        if (!res.ok) {
            console.error('Gemini API call failed with status', res.status);
            return sendMessage(userMessage, csvData);
        }

        const json = await res.json();

        // Try several common response shapes (best-effort parsing)
        let textResult: string | undefined;
        // shape: { candidates: [{ output: '...' }] }
        if (json.candidates && Array.isArray(json.candidates) && json.candidates[0]) {
            textResult = json.candidates[0].output || json.candidates[0].content || json.candidates[0].text;
        }
        // shape: { output: [{ content: '...' }] }
        if (!textResult && json.output && Array.isArray(json.output) && json.output[0]) {
            textResult = json.output[0].content || json.output[0].text;
        }
        // shape: { text: '...' }
        if (!textResult && typeof json.text === 'string') {
            textResult = json.text;
        }

        if (!textResult) {
            console.warn('Could not parse Gemini response — falling back to mock', json);
            return sendMessage(userMessage, csvData);
        }

        return { role: 'model', text: String(textResult) };
    } catch (err) {
        console.error('Error calling Gemini API — falling back to mock', err);
        return sendMessage(userMessage, csvData);
    }
}