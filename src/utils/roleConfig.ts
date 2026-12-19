import React from 'react';
import { Feather } from '@expo/vector-icons';
import { DocumentTemplateId, UserRole } from '@/types';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export interface RoleToolItem {
  id: 'contracts' | 'calculator' | 'generator';
  route: '/contracts' | '/calculator' | '/documents/generator';
  icon: FeatherName;
  title: string;
  subtitle: string;
}

export interface RoleConfig {
  id: UserRole;
  shortLabel: string;
  modeBadge: string;
  optionTitle: string;
  optionSubtitle: string;
  optionIcon: FeatherName;
  previewSummary: string;
  setupTitle: string;
  setupSubtitle: string;
  setupSteps: [string, string, string];
  homeGreetingFallback: string;
  homeSubtitle: string;
  composerPlaceholder: string;
  quickCalcTitle: string;
  quickCalcSubtitle: string;
  quickCalcResultLabel: string;
  topicChips: Array<{ label: string; question: string }>;
  toolsOrder: RoleToolItem[];
  assistantSubtitle: string;
  assistantEmptyTitle: string;
  assistantTopicPrompts: Record<string, string[]>;
  documentsSubtitle: string;
  featuredTool: 'calculator' | 'contracts';
  featuredTitle: string;
  featuredSubtitle: string;
  templateOrder: DocumentTemplateId[];
}

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  kiraci: {
    id: 'kiraci',
    shortLabel: 'Kiracı',
    modeBadge: 'Kiracı Modu',
    optionTitle: 'Kiracıyım',
    optionSubtitle: 'Kira artışı sınırı, depozito iadesi ve kiracı hakları',
    optionIcon: 'home',
    previewSummary: 'Yasal zam itirazı, depozito iadesi ve riskli madde kontrolü öne çıkarılır.',
    setupTitle: 'Kiracı rehberiniz hazırlanıyor',
    setupSubtitle: 'Haklarınızı korumaya yönelik araçlar ve soru önerileri düzenleniyor.',
    setupSteps: [
      'Kira artışı itiraz ve depozito araçları öne çıkarılıyor',
      'Kiracı odaklı soru başlıkları yükleniyor',
      'Sözleşme risk kontrolleri önceliklendiriliyor',
    ],
    homeGreetingFallback: 'Haklarınızı sade dille öğrenin',
    homeSubtitle: 'Yasal artış sınırı, depozito ve tahliye konularında yanınızdayız.',
    composerPlaceholder: 'Örn: Ev sahibim kirayı %60 artırmak istiyor...',
    quickCalcTitle: 'İstenen zam yasal mı?',
    quickCalcSubtitle: 'Mevcut kiranızı yazın, ödeyebileceğiniz en yüksek tutarı görün',
    quickCalcResultLabel: 'Yasal üst sınır',
    topicChips: [
      { label: 'Kira Artışı', question: 'Ev sahibim kirayı istediği kadar artırabilir mi?' },
      { label: 'Depozito İadesi', question: 'Depozitomu nasıl geri alabilirim?' },
      { label: 'Tahliye Hakları', question: 'Ev sahibi beni hangi durumlarda tahliye edebilir?' },
      { label: 'Kombi & Arıza', question: 'Kombi tamir masrafını kim öder?' },
    ],
    toolsOrder: [
      {
        id: 'calculator',
        route: '/calculator',
        icon: 'percent',
        title: 'Kira artışını kontrol et',
        subtitle: 'İstenen zammın yasal üst sınırı aşıp aşmadığını hesaplayın',
      },
      {
        id: 'contracts',
        route: '/contracts',
        icon: 'file-text',
        title: 'Sözleşmemi incele',
        subtitle: 'Sözleşmenizdeki aleyhinize olabilecek maddeleri bulun',
      },
      {
        id: 'generator',
        route: '/documents/generator',
        icon: 'edit-3',
        title: 'İtiraz veya depozito yazısı hazırla',
        subtitle: 'Artış itirazı, depozito talebi ve tamirat bildirimi taslakları',
      },
    ],
    assistantSubtitle: 'Kiracı odaklı sorular ve TBK dayanaklı yanıtlar',
    assistantEmptyTitle: 'Kiracı olarak neyi merak ediyorsunuz?',
    assistantTopicPrompts: {
      'Kira Artışı': [
        'Ev sahibim kirayı istediği kadar artırabilir mi?',
        'Yasal sınırın üstündeki zamma nasıl itiraz ederim?',
        'Ara dönemde kira artışı istenebilir mi?',
      ],
      Depozito: [
        'Depozitomu nasıl geri alabilirim?',
        'Ev sahibi boya ve temizlik için depozito kesebilir mi?',
        'Depozito iadesi ne kadar sürede yapılmalı?',
      ],
      Tahliye: [
        'Ev sahibi kendim oturacağım diyerek çıkarabilir mi?',
        'Ev satılırsa hemen çıkmak zorunda mıyım?',
        'Tahliye taahhütnamesi imzalarsam ne olur?',
      ],
      'Arıza & Aidat': [
        'Kombi tamir masrafını kim öder?',
        'Bina mantolama ve demirbaş giderini kim öder?',
        'Ev sahibi tamiratı yaptırmazsa ne yapabilirim?',
      ],
    },
    documentsSubtitle: 'İtiraz, depozito ve sözleşme kontrol araçları',
    featuredTool: 'calculator',
    featuredTitle: 'Kira Artışı Kontrolü',
    featuredSubtitle: 'Yasal üst sınırı ve istenen zam farkını anında karşılaştırın',
    templateOrder: ['kira_artis_itiraz', 'depozito_iade', 'tamirat_bildirim', 'tespit_on_ihtar'],
  },

  ev_sahibi: {
    id: 'ev_sahibi',
    shortLabel: 'Ev sahibi',
    modeBadge: 'Ev Sahibi Modu',
    optionTitle: 'Ev sahibiyim',
    optionSubtitle: 'Yasal artış oranı, 5 yıl kira tespiti ve ihtar taslakları',
    optionIcon: 'key',
    previewSummary: 'Yasal artış hesabı, 5 yıl kira tespit ön yazısı ve tahliye kuralları öne çıkarılır.',
    setupTitle: 'Ev sahibi ekranınız hazırlanıyor',
    setupSubtitle: 'Yasal artış, kira tespit ve bildirim araçları sizin için sıralanıyor.',
    setupSteps: [
      'Yasal artış ve 5 yıl tespit araçları öne çıkarılıyor',
      'Ev sahibi odaklı mevzuat soruları yükleniyor',
      'İhtar ve ön yazı taslakları ilk sıraya alınıyor',
    ],
    homeGreetingFallback: 'Kira sürecinizi yasal zeminde yönetin',
    homeSubtitle: 'Artış sınırı, bildirim süreleri ve kira tespiti için net rehber.',
    composerPlaceholder: 'Örn: Kiracım 5 yılı doldurdu, kira tespiti nasıl yapılır?',
    quickCalcTitle: 'Yasal olarak ne kadar artırabilirsiniz?',
    quickCalcSubtitle: 'Mevcut kira tutarına göre uygulanabilecek tavanı hemen görün',
    quickCalcResultLabel: 'Uygulanabilir tavan',
    topicChips: [
      { label: '5 Yıl Kira Tespiti', question: '5 yılı dolduran kirada artış nasıl hesaplanır?' },
      { label: 'Tahliye Şartları', question: 'İhtiyaç nedeniyle tahliye şartları nelerdir?' },
      { label: 'Kira Gecikmesi', question: 'Kiracı kirayı geciktirirse hangi yolları izleyebilirim?' },
      { label: '10 Yıl Süresi', question: '10 yıllık uzama süresi sonunda sözleşmeyi nasıl sonlandırabilirim?' },
    ],
    toolsOrder: [
      {
        id: 'calculator',
        route: '/calculator',
        icon: 'percent',
        title: 'Yasal kira artışını hesapla',
        subtitle: 'TÜFE tavanı ve 5 yıl uygunluk durumunu tek adımda görün',
      },
      {
        id: 'generator',
        route: '/documents/generator',
        icon: 'edit-3',
        title: 'Kira tespiti ve bildirim yazısı hazırla',
        subtitle: 'Uzlaşma ön yazısı ve resmi bildirim taslakları oluşturun',
      },
      {
        id: 'contracts',
        route: '/contracts',
        icon: 'file-text',
        title: 'Mevcut sözleşmeyi gözden geçir',
        subtitle: 'Geçersiz veya eksik kalmış maddeleri önceden tespit edin',
      },
    ],
    assistantSubtitle: 'Ev sahibi odaklı artış, tespit ve tahliye rehberi',
    assistantEmptyTitle: 'Ev sahibi olarak hangi konuda destek istersiniz?',
    assistantTopicPrompts: {
      'Artış & Tespit': [
        '5 yılı dolduran kirada artış nasıl hesaplanır?',
        'Kira tespit davası açmadan önce arabuluculuk gerekir mi?',
        'Yasal artış oranını kiracıya ne zaman bildirmeliyim?',
      ],
      Tahliye: [
        'İhtiyaç nedeniyle tahliye şartları nelerdir?',
        '10 yıllık uzama süresi sonunda sözleşmeyi nasıl sonlandırabilirim?',
        'İki haklı ihtar ile tahliye nasıl işler?',
      ],
      'Ödeme & Aidat': [
        'Kiracı kirayı geciktirirse hangi yolları izleyebilirim?',
        'Kiracı apartman aidatını ödemezse sorumluluk kimdedir?',
        'Evden çıkarken oluşan hasarlar depozitodan düşülür mü?',
      ],
      'Sözleşme & Bakım': [
        'Hangi tadilat masrafları ev sahibine aittir?',
        'Yeni sözleşmeye depozito maddesini nasıl yazmalıyım?',
        'Kefil şartının geçerli olması için ne gerekir?',
      ],
    },
    documentsSubtitle: 'Artış hesabı, kira tespiti ön yazısı ve sözleşme araçları',
    featuredTool: 'calculator',
    featuredTitle: 'Yasal Artış & 5 Yıl Kontrolü',
    featuredSubtitle: 'Yeni dönem kira tavanını ve kira tespit uygunluğunu hesaplayın',
    templateOrder: ['tespit_on_ihtar', 'kira_artis_itiraz', 'depozito_iade', 'tamirat_bildirim'],
  },

  sozlesme_oncesi: {
    id: 'sozlesme_oncesi',
    shortLabel: 'Yeni sözleşme',
    modeBadge: 'Sözleşme Öncesi',
    optionTitle: 'Ev kiralayacağım',
    optionSubtitle: 'İmza atmadan önce sözleşme maddelerini kontrol edeceğim',
    optionIcon: 'file-text',
    previewSummary: 'Sözleşme kontrolü, depozito tavanı ve tahliye taahhüdü uyarıları öne çıkarılır.',
    setupTitle: 'Sözleşme kontrol alanınız hazırlanıyor',
    setupSubtitle: 'İmza öncesi dikkat etmeniz gereken tüm kontroller önceliklendiriliyor.',
    setupSteps: [
      'PDF ve fotoğraf sözleşme tarayıcı ilk sıraya alınıyor',
      'İmza öncesi risk ve depozito uyarıları yükleniyor',
      'Gelecek yılki kira artış simülasyonu hazırlanıyor',
    ],
    homeGreetingFallback: 'İmza atmadan önce kontrol edin',
    homeSubtitle: 'Riskli maddeleri, depozito sınırını ve aidat kurallarını netleştirin.',
    composerPlaceholder: 'Örn: Sözleşmede tahliye taahhütnamesi var, imzalamalı mıyım?',
    quickCalcTitle: 'Gelecek yılki kira ne kadar olur?',
    quickCalcSubtitle: 'Anlaşacağınız kirayı yazıp bir sonraki yılın yasal tavanını görün',
    quickCalcResultLabel: 'Tahmini yıllık tavan',
    topicChips: [
      { label: 'Tahliye Taahhüdü', question: 'Tahliye taahhütnamesi imzalarsam ne olur?' },
      { label: 'Depozito Sınırı', question: 'Ev sahibi en fazla kaç kira depozito isteyebilir?' },
      { label: 'Riskli Maddeler', question: 'Kira sözleşmesi imzalamadan önce nelere dikkat etmeliyim?' },
      { label: 'Demirbaş & Boya', question: 'Boya ve demirbaş teslim tutanağı neden önemlidir?' },
    ],
    toolsOrder: [
      {
        id: 'contracts',
        route: '/contracts',
        icon: 'file-text',
        title: 'Sözleşme taslağını şimdi kontrol et',
        subtitle: 'Fotoğraf veya PDF yükleyip riskli maddeleri imzadan önce görün',
      },
      {
        id: 'calculator',
        route: '/calculator',
        icon: 'percent',
        title: 'Gelecek yıl artış tavanını gör',
        subtitle: 'Teklif edilen kira bedelinin yıllık artış etkisini hesaplayın',
      },
      {
        id: 'generator',
        route: '/documents/generator',
        icon: 'edit-3',
        title: 'Örnek dilekçe ve bildirimleri incele',
        subtitle: 'Kira sürecinde ihtiyaç duyabileceğiniz hazır taslaklar',
      },
    ],
    assistantSubtitle: 'İmza öncesi sözleşme ve hak kontrolü',
    assistantEmptyTitle: 'İmzalamadan önce neyi kontrol etmek istersiniz?',
    assistantTopicPrompts: {
      'Sözleşme Kontrolü': [
        'Kira sözleşmesi imzalamadan önce nelere dikkat etmeliyim?',
        'Tahliye taahhütnamesi imzalarsam ne olur?',
        'Dövizle veya yüksek oranlı artış maddesi geçerli mi?',
      ],
      'Depozito & Ödeme': [
        'Ev sahibi en fazla kaç kira depozito isteyebilir?',
        'Depozito bankada vadeli hesaba mı yatırılmalı?',
        'Emlakçı komisyonu yasal olarak en fazla ne kadardır?',
      ],
      'Teslim & Masraflar': [
        'Boya ve demirbaş teslim tutanağı neden önemlidir?',
        'Kombi ve demirbaş arızalarından kim sorumlu olur?',
        'Kiracı apartman aidatının hangi kalemlerini öder?',
      ],
      'Kira Süresi': [
        '1 yıllık kira sözleşmesi bitince evden çıkmak zorunda mıyım?',
        'Sözleşmeden erken çıkmak istersem ne olur?',
        'Tapu sahibi olmayan biriyle sözleşme imzalanır mı?',
      ],
    },
    documentsSubtitle: 'İmza öncesi sözleşme tarama ve hazır taslaklar',
    featuredTool: 'contracts',
    featuredTitle: 'Sözleşme Taslağını Kontrol Et',
    featuredSubtitle: 'İmzalamadan önce fotoğraf, PDF veya metin yükleyip riskleri görün',
    templateOrder: ['depozito_iade', 'tamirat_bildirim', 'kira_artis_itiraz', 'tespit_on_ihtar'],
  },
};

export const ROLE_ORDER: UserRole[] = ['kiraci', 'ev_sahibi', 'sozlesme_oncesi'];
