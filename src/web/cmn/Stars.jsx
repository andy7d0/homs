export function Stars({ count, size = 14 }) {
  const stars = [];
  for (let i = 0; i < 5; i++) {
    stars.push(
      <span
        key={i}
        style={{
          color: i < count ? '#c4a56e' : 'rgba(196,165,110,0.2)',
          fontSize: size,
          lineHeight: 1,
          textShadow: i < count ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
        }}
      >
        ★
      </span>
    );
  }
  return <span style={{ display: 'inline-flex', gap: 1 }}>{stars}</span>;
}