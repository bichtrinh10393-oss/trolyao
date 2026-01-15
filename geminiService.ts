
import { SYSTEM_INSTRUCTION } from "./constants";

export class DigitalCitizenAssistant {
  private history: any[] = [];
  private missionTitle: string;

  constructor(missionTitle: string) {
    this.missionTitle = missionTitle;
    this.history = [];
  }

  /**
   * Xử lý chuỗi văn bản từ AI để đảm bảo JSON sạch
   */
  private cleanJsonResponse(text: string): string {
    let cleaned = text.trim();
    // Loại bỏ các khối ```json ... ``` nếu AI vô tình thêm vào
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*|\s*```$/g, '');
    }
    return cleaned;
  }

  /**
   * Gửi yêu cầu đến Vercel Serverless Function (/api/gemini)
   */
  private async fetchGemini(prompt: string) {
    this.history.push({
      role: 'user',
      parts: [{ text: prompt }]
    });

    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: this.history,
          systemInstruction: SYSTEM_INSTRUCTION
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || 'Lỗi kết nối Server');
      }

      const data = await response.json();
      const rawText = data.text;
      
      // Thêm phản hồi của mô hình vào lịch sử để giữ ngữ cảnh
      this.history.push({
        role: 'model',
        parts: [{ text: rawText }]
      });

      // Làm sạch và parse JSON
      const cleanedJson = this.cleanJsonResponse(rawText);
      return JSON.parse(cleanedJson);
    } catch (err) {
      console.error("Lỗi fetchGemini:", err);
      throw err;
    }
  }

  /**
   * Bắt đầu nhiệm vụ mới
   */
  async startMission(missionTitle: string) {
    const prompt = `Bắt đầu ${missionTitle}. Hãy giới thiệu nhiệm vụ và đưa ra tình huống đầu tiên dưới dạng JSON.`;
    return this.fetchGemini(prompt);
  }

  /**
   * Xử lý câu trả lời của học sinh
   */
  async processResponse(userInput: string) {
    return this.fetchGemini(userInput);
  }
}
