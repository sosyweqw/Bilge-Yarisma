import { Linking } from 'react-native';

export const BRAND = {
  name: 'KiraBilge',
  slogan: 'Haklarını bil, bilinçli hareket et.',
  tagline:
    'Türkiye’de 15 temel hukuk alanında mevzuat dayanaklı, sade Türkçe yapay zekâ hukuk bilgi platformu.',
  email: 'hakbileu@gmail.com',
  mailto: 'mailto:hakbileu@gmail.com',
  modelLabel: 'Llama 3.3 70B (Groq)',
  version: '2.0.0',
  disclaimer:
    'KiraBilge bir avukat değildir ve avukat-müvekkil ilişkisi oluşturmaz. Sunulan içerikler genel bilgilendirme amaçlıdır; somut uyuşmazlıklarda bir avukata veya baro adli yardım bürosuna başvurun.',
} as const;

export function openSupportEmail(subject?: string): void {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  void Linking.openURL(`${BRAND.mailto}${query}`);
}
