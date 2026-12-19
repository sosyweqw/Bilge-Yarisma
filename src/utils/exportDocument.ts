import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function sharePlainText(title: string, text: string): Promise<boolean> {
  try {
    await Share.share({
      title,
      message: text,
    });
    return true;
  } catch {
    return false;
  }
}

export async function exportDocumentAsPdf(title: string, content: string): Promise<'shared' | 'printed' | 'downloaded' | 'failed'> {
  const safeHtml = content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  const html = `
    <!DOCTYPE html>
    <html lang="tr">
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 36px; color: #111827; line-height: 1.65; font-size: 13px; }
          .draft-banner { border: 1px solid #B91C1C; color: #991B1B; padding: 8px 12px; font-size: 11px; margin-bottom: 24px; }
          h1 { font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid #E5E7EB; padding-bottom: 8px; }
          .content { white-space: normal; }
          .footer { margin-top: 32px; font-size: 10px; color: #6B7280; border-top: 1px solid #E5E7EB; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="draft-banner"><strong>TASLAK METİN:</strong> Bu belge KiraBilge tarafından oluşturulmuş bir taslaktır. Hukuki tavsiye niteliği taşımaz; göndermeden önce bilgilerinizi doğrulayınız ve gerekirse bir avukata danışınız.</div>
        <h1>${title}</h1>
        <div class="content">${safeHtml}</div>
        <div class="footer">KiraBilge · Haklarını bil, bilinçli hareket et. · hakbileu@gmail.com</div>
      </body>
    </html>
  `;

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${title.toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '_')}.txt`;
        anchor.click();
        URL.revokeObjectURL(url);
        return 'downloaded';
      }
      return 'failed';
    }

    const { uri } = await Print.printToFileAsync({ html });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: title,
        UTI: 'com.adobe.pdf',
      });
      return 'shared';
    }
    await Print.printAsync({ html });
    return 'printed';
  } catch {
    return 'failed';
  }
}
