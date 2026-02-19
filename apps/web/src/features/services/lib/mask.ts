import type { MaskPoint, PointKey, ProcedureCategoryId } from "../model/constants";

function drawSoftCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  strength = 1
): void {
  const gradient = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
  gradient.addColorStop(0, `rgba(255,255,255,${Math.min(1, 0.85 + strength * 0.15)})`);
  gradient.addColorStop(1, "rgba(255,255,255,0.88)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawSoftLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number
): void {
  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  gradient.addColorStop(0, "rgba(255,255,255,0.75)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.98)");
  gradient.addColorStop(1, "rgba(255,255,255,0.75)");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawSoftEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  rotation = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const gradient = ctx.createRadialGradient(0, 0, Math.min(radiusX, radiusY) * 0.2, 0, 0, Math.max(radiusX, radiusY));
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(1, "rgba(255,255,255,0.84)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function buildMaskDataUrl(
  width: number,
  height: number,
  points: MaskPoint[],
  intensity: number,
  procedure: ProcedureCategoryId
): string {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(width));
  canvas.height = Math.max(1, Math.floor(height));

  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const toPx = (point: MaskPoint) => ({ x: point.nx * canvas.width, y: point.ny * canvas.height });
  const byKey = Object.fromEntries(points.map((point) => [point.key, point])) as Partial<Record<PointKey, MaskPoint>>;
  const baseRadius = Math.max(10, Math.round(canvas.width * (0.02 + (intensity / 100) * 0.028)));

  if (procedure === "rhinoplasty" || procedure === "nose_bridge_filler") {
    const glabella = byKey.glabella ? toPx(byKey.glabella) : null;
    const noseTip = byKey.noseTip ? toPx(byKey.noseTip) : null;
    if (glabella && noseTip) {
      const lineWidth = Math.max(12, baseRadius * 1.2);
      drawSoftLine(ctx, glabella.x, glabella.y, noseTip.x, noseTip.y, lineWidth);
      drawSoftEllipse(ctx, noseTip.x, noseTip.y, lineWidth * 0.7, lineWidth * 0.5);
    }
  } else if (procedure === "jaw_contouring") {
    const leftJaw = byKey.leftJaw ? toPx(byKey.leftJaw) : null;
    const chin = byKey.chin ? toPx(byKey.chin) : null;
    const rightJaw = byKey.rightJaw ? toPx(byKey.rightJaw) : null;
    if (leftJaw && chin && rightJaw) {
      const jawWidth = Math.max(14, baseRadius * 1.15);
      drawSoftLine(ctx, leftJaw.x, leftJaw.y, chin.x, chin.y, jawWidth);
      drawSoftLine(ctx, chin.x, chin.y, rightJaw.x, rightJaw.y, jawWidth);
      drawSoftCircle(ctx, chin.x, chin.y, jawWidth * 0.7, 1);
    }
  } else if (procedure === "chin_augmentation") {
    const leftJaw = byKey.leftJaw ? toPx(byKey.leftJaw) : null;
    const chin = byKey.chin ? toPx(byKey.chin) : null;
    const rightJaw = byKey.rightJaw ? toPx(byKey.rightJaw) : null;

    if (leftJaw && chin && rightJaw) {
      const chinWidth = Math.max(16, baseRadius * 1.35);
      drawSoftLine(ctx, leftJaw.x, leftJaw.y, chin.x, chin.y, chinWidth);
      drawSoftLine(ctx, chin.x, chin.y, rightJaw.x, rightJaw.y, chinWidth);
      drawSoftEllipse(ctx, chin.x, chin.y + chinWidth * 0.08, chinWidth * 0.95, chinWidth * 0.72);
    }
  } else if (procedure === "double_eyelid" || procedure === "under_eye_filler") {
    const leftEye = byKey.leftEyeOuter ? toPx(byKey.leftEyeOuter) : null;
    const rightEye = byKey.rightEyeOuter ? toPx(byKey.rightEyeOuter) : null;
    if (leftEye) {
      drawSoftEllipse(
        ctx,
        leftEye.x,
        leftEye.y + (procedure === "under_eye_filler" ? baseRadius * 0.45 : -baseRadius * 0.2),
        baseRadius * 0.95,
        baseRadius * (procedure === "under_eye_filler" ? 0.55 : 0.35)
      );
    }
    if (rightEye) {
      drawSoftEllipse(
        ctx,
        rightEye.x,
        rightEye.y + (procedure === "under_eye_filler" ? baseRadius * 0.45 : -baseRadius * 0.2),
        baseRadius * 0.95,
        baseRadius * (procedure === "under_eye_filler" ? 0.55 : 0.35)
      );
    }
  } else if (procedure === "lip_plump" || procedure === "lip_lift") {
    const upperLip = byKey.upperLipCenter ? toPx(byKey.upperLipCenter) : null;
    const lowerLip = byKey.lowerLipCenter ? toPx(byKey.lowerLipCenter) : null;
    if (upperLip) {
      drawSoftEllipse(ctx, upperLip.x, upperLip.y, baseRadius * 1.2, baseRadius * 0.55);
    }
    if (lowerLip) {
      drawSoftEllipse(ctx, lowerLip.x, lowerLip.y, baseRadius * 1.15, baseRadius * 0.62);
    }
    if (procedure === "lip_lift") {
      const noseTip = byKey.noseTip ? toPx(byKey.noseTip) : null;
      if (noseTip && upperLip) {
        drawSoftLine(ctx, noseTip.x, noseTip.y, upperLip.x, upperLip.y, Math.max(10, baseRadius * 0.8));
      }
    }
  } else {
    for (const point of points) {
      const { x, y } = toPx(point);
      drawSoftCircle(ctx, x, y, baseRadius);
    }
  }

  return canvas.toDataURL("image/png");
}
