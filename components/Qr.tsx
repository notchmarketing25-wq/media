import QRCode from "qrcode";
import { qrPayload } from "@/lib/tickets";

export async function Qr({ code, size = 160 }: { code: string; size?: number }) {
  const svg = await QRCode.toString(qrPayload(code), { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0D0F0E", light: "#ffffff" } });
  return <div className="rounded-xl bg-white p-1" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", `<svg width="${size - 8}" height="${size - 8}" `) }} />;
}
