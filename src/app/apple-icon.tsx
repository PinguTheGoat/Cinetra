import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0A0A0A',
          borderRadius: '38px',
        }}
      >
        <svg width="180" height="180" viewBox="0 0 64 64" fill="none">
          <path
            d="M 43.15 21.96 A 15 15 0 1 0 43.15 42.04"
            stroke="#FAFAFA"
            strokeWidth="7"
            strokeLinecap="butt"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
