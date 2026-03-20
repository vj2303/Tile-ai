export type Language = 'hi' | 'mr' | 'en'

export interface Message {
  role: 'user' | 'assistant'
  content: string
}

export interface QuickQuestion {
  label: string
  text: string
}

export const LANGUAGES = [
  { code: 'hi' as Language, label: 'हिंदी', flag: '' },
  { code: 'mr' as Language, label: 'मराठी', flag: '' },
  { code: 'en' as Language, label: 'English', flag: '' },
]

export const QUICK_QUESTIONS: Record<Language, QuickQuestion[]> = {
  hi: [
    { label: 'टाइल्स के प्रकार', text: 'आपके पास कौन कौन से टाइल्स उपलब्ध हैं?' },
    { label: 'कीमत', text: 'टाइल्स की कीमत क्या है?' },
    { label: 'बाथरूम', text: 'बाथरूम के लिए कौन से टाइल्स अच्छे हैं?' },
    { label: 'फर्श', text: 'हॉल के फर्श के लिए सबसे अच्छे टाइल्स कौन से हैं?' },
    { label: 'ऑफर', text: 'अभी कौन से ऑफर चल रहे हैं?' },
  ],
  mr: [
    { label: 'टाइल्सचे प्रकार', text: 'तुमच्याकडे कोणत्या प्रकारचे टाइल्स उपलब्ध आहेत?' },
    { label: 'किंमत', text: 'टाइल्सची किंमत किती आहे?' },
    { label: 'बाथरूम', text: 'बाथरूमसाठी कोणते टाइल्स चांगले आहेत?' },
    { label: 'फरशी', text: 'हॉलच्या फरशीसाठी सर्वोत्तम टाइल्स कोणते?' },
    { label: 'ऑफर', text: 'सध्या कोणते ऑफर आहेत?' },
  ],
  en: [
    { label: 'Tile types', text: 'What types of tiles do you have?' },
    { label: 'Pricing', text: 'What are your tile prices?' },
    { label: 'Bathroom', text: 'Which tiles are best for bathroom?' },
    { label: 'Flooring', text: 'Best tiles for hall flooring?' },
    { label: 'Offers', text: 'What offers are available right now?' },
  ],
}

export const GREETINGS: Record<Language, string> = {
  hi: 'नमस्ते! 🙏 मैं आपका टाइल्स असिस्टेंट हूँ। हमारे कलेक्शन, कीमतें और ऑफर के बारे में पूछें।',
  mr: 'नमस्कार! 🙏 मी तुमचा टाइल्स सहाय्यक आहे. आमच्या संग्रह, किंमती आणि ऑफरबद्दल विचारा.',
  en: 'Hello! 🙏 I\'m your tiles assistant. Ask me about our collection, prices, and current offers.',
}

export const SPEECH_LANG: Record<Language, string> = {
  hi: 'hi-IN',
  mr: 'mr-IN',
  en: 'en-IN',
}

export const PLACEHOLDER: Record<Language, string> = {
  hi: 'यहाँ टाइप करें...',
  mr: 'येथे टाइप करा...',
  en: 'Type your question here...',
}
