interface SealProps {
  chars?: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'cinnabar' | 'ink';
}

export function Seal({ chars = '以史', size = 'md', tone = 'cinnabar' }: SealProps) {
  return (
    <span className={`seal seal-${size} seal-${tone}`} aria-hidden="true">
      {chars.split('').map((char, index) => (
        <i key={`${char}-${index}`}>{char}</i>
      ))}
    </span>
  );
}
