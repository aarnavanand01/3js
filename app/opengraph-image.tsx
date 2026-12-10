import { ImageResponse } from 'next/og';

export const alt = 'Aarnav Anand — Full Stack Developer';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#0b0b1a',
          color: '#f2f4fb',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ color: '#a18dff', fontSize: 24, letterSpacing: 8 }}>AARNAV ANAND · DEVELOPER</div>
        <div style={{ marginTop: 32, fontSize: 76, fontWeight: 700, letterSpacing: -4 }}>Building for the universe.</div>
        <div style={{ marginTop: 25, color: '#a7aec4', fontSize: 30 }}>Full Stack Developer · Product Builder</div>
        <div style={{ position: 'absolute', right: 95, bottom: 90, width: 180, height: 180, border: '2px solid #7c5cff', borderRadius: 100 }} />
      </div>
    ),
    size,
  );
}
