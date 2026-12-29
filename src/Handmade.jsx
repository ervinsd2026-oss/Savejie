import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Search, Gift, Clock3, Heart, Sparkles, Check } from 'lucide-react'
import './Handmade.css'

const commonsImage = file => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1000'

const crafts = [
  {
    "id": 1,
    "title": "Papīra rožu pušķis",
    "category": "Dekori",
    "cost": "3–7 €",
    "materials": "Rozā un zaļš biezais papīrs, šķēres, zīmulis, līme, floristikas stieple vai koka iesmiņi, zaļā floristikas lente, dekoratīvais ietinamais papīrs.",
    "steps": [
      "Sagatavo papīru un izgriez vairākas ziedlapu formas. Katram ziedam vajadzīgas mazākas ziedlapiņas vidum un lielākas ārējai kārtai.",
      "Ar zīmuli vai apaļu kociņu viegli ieloki ziedlapu malas, lai tās iegūtu dabisku izliekumu.",
      "No nelielas papīra strēmeles izveido zieda centru. Apkārt tam pielīmē mazākās ziedlapiņas, pēc tam pakāpeniski pievieno lielākās.",
      "Pie zieda pamatnes piestiprini floristikas stiepli vai koka iesmiņu. Aptin kātiņu ar zaļu floristikas lenti un pievieno papīra lapiņas.",
      "Atkārto, līdz izveidots vēlamais rožu skaits. Sakārto ziedus dažādos augstumos, nostiprini kātiņus kopā un aptin pušķi ar dekoratīvo papīru."
    ],
    "description": "Izveido papīra ziedu pušķi: izgriez un veido ziedlapiņas, saliec tās rožu formā, piestiprini kātiņus un sakārto ziedus pušķī.",
    "images": [commonsImage("Collection of Paper Flowers.jpg")],
    "time": "60–90 min",
    "imageCredits": [{"author":"Olugold","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Collection_of_Paper_Flowers.jpg"}],
    "stepImages": []
  },
  {
    "id": 2,
    "title": "Personalizēta apsveikuma kartīte",
    "category": "Kartītes",
    "cost": "1–3 €",
    "materials": "Biezs papīrs, krāsains kartons, līme, pildspalvas",
    "steps": [
      "Saloki kartonu",
      "izveido dekoratīvu priekšpusi",
      "pievieno vārdu vai vēlējumu",
      "ļauj līmei nožūt."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Handcrafted greeting card made by quilling red n white flowers.jpg")],
    "imageCredits": [{"author":"Mahakmittal","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Handcrafted_greeting_card_made_by_quilling_red_n_white_flowers.jpg"}],
    "stepImages": []
  },
  {
    "id": 3,
    "title": "Dekorēta stikla burciņa",
    "category": "Dekori",
    "cost": "1–4 €",
    "materials": "Tīra burciņa, aukla, krāsa, lentes",
    "steps": [
      "Nomazgā un nosusini burciņu",
      "nokrāso vai aptin ar auklu",
      "pievieno dekoru",
      "izmanto kā vāzi vai dāvanu trauku."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Mother's day gifts.jpg")],
    "imageCredits": [{"author":"Durova","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Mother%27s_day_gifts.jpg"}],
    "stepImages": []
  },
  {
    "id": 4,
    "title": "Pērļota rokassprādze",
    "category": "Rotas",
    "cost": "2–6 €",
    "materials": "Pērlītes, elastīgā aukla, šķēres",
    "steps": [
      "Izmēri auklu",
      "izkārto pērlītes vēlamajā secībā",
      "saver tās",
      "sasien stingru mezglu",
      "paslēp mezglu pērlītē."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("A handmade beaded bracelets.jpg")],
    "imageCredits": [{"author":"Ccfashion16","license":"GFDL 1.2 / CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:A_handmade_beaded_bracelets.jpg"}],
    "stepImages": []
  },
  {
    "id": 5,
    "title": "Foto atmiņu albums",
    "category": "Foto dāvanas",
    "cost": "4–10 €",
    "materials": "Albums, fotogrāfijas, uzlīmes, pildspalva",
    "steps": [
      "Izvēlies kopīgas fotogrāfijas",
      "sakārto tās hronoloģiski",
      "pievieno īsus parakstus",
      "izrotā lapas."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Junk Journal pages and cover.jpg")],
    "imageCredits": [{"author":"Artisannie","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Junk_Journal_pages_and_cover.jpg"}],
    "stepImages": []
  },
  {
    "id": 6,
    "title": "Auduma maisiņš ar apdruku",
    "category": "Šūšana",
    "cost": "3–8 €",
    "materials": "Auduma maisiņš, tekstila krāsas, trafarets",
    "steps": [
      "Izgludini maisiņu",
      "ievieto kartonu",
      "uzliec trafaretu",
      "uzklāj tekstila krāsu",
      "ļauj nožūt pēc krāsas norādēm."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Hakka-style floral print fabric tote bag.jpg")],
    "imageCredits": [{"author":"Mk2010","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Hakka-style_floral_print_fabric_tote_bag.jpg"}],
    "stepImages": []
  },
  {
    "id": 7,
    "title": "Dzijas pušķu dekors",
    "category": "Dekori",
    "cost": "2–5 €",
    "materials": "Dzija, kartons, šķēres, aukla",
    "steps": [
      "Aptin dziju ap kartonu",
      "vienā galā sasien",
      "otrā pārgriez",
      "izlīdzini pušķi",
      "pievieno auklu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Sparkly pom poms.jpg")],
    "imageCredits": [{"author":"Mvolz","license":"CC0 1.0","url":"https://commons.wikimedia.org/wiki/File:Sparkly_pom_poms.jpg"}],
    "stepImages": []
  },
  {
    "id": 8,
    "title": "Paštaisīta grāmatzīme",
    "category": "Kartītes",
    "cost": "0,50–2 €",
    "materials": "Kartons, lentīte, uzlīmes, laminēšanas plēve pēc izvēles",
    "steps": [
      "Izgriez šauru kartona strēmeli",
      "izrotā abas puses",
      "izdur caurumu",
      "piesien lentīti."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Hand made bookmark.jpg")],
    "imageCredits": [{"author":"Zipig","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Hand_made_bookmark.jpg"}],
    "stepImages": []
  },
  {
    "id": 9,
    "title": "Smaržīgs skapja maisiņš",
    "category": "Šūšana",
    "cost": "2–5 €",
    "materials": "Auduma gabals, lavanda, diegs, lente",
    "steps": [
      "Izgriez divus auduma gabalus",
      "sašuj trīs malas",
      "ieber kaltētu lavandu",
      "aizšuj",
      "piesien lentīti."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Lavender Sachets.jpg")],
    "imageCredits": [{"author":"Le Petit Poulailler","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Lavender_Sachets.jpg"}],
    "stepImages": []
  },
  {
    "id": 10,
    "title": "Dekoratīva sveces apliece",
    "category": "Dekori",
    "cost": "1–4 €",
    "materials": "Stikla svečturis, aukla, dekoratīvas detaļas",
    "steps": [
      "Notīri svečturi",
      "aptin ārpusi ar auklu vai lenti",
      "nostiprini dekorus",
      "pārliecinies, ka nekas neaizskar liesmu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("CandleHolder.jpg")],
    "imageCredits": [{"author":"Shane Cyrus","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:CandleHolder.jpg"}],
    "stepImages": []
  },
  {
    "id": 11,
    "title": "Auklā mezglots sienas dekors",
    "category": "Dekori",
    "cost": "4–12 €",
    "materials": "Kokvilnas aukla, koka nūjiņa, šķēres",
    "steps": [
      "Sagriez vienāda garuma auklas",
      "piestiprini pie nūjiņas",
      "veido vienkāršus mezglus",
      "apgriez apakšmalu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Macrame.jpg")],
    "imageCredits": [{"author":"Henna","license":"CC BY-SA 1.0","url":"https://commons.wikimedia.org/wiki/File:Macrame.jpg"}],
    "stepImages": []
  },
  {
    "id": 12,
    "title": "Roku darināta matu gumija",
    "category": "Šūšana",
    "cost": "1–3 €",
    "materials": "Auduma strēmele, gumija, diegs",
    "steps": [
      "Saloki audumu gareniski",
      "sašuj malu",
      "izgriez uz labo pusi",
      "ievērc gumiju",
      "savieno galus."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Scrunchy1.jpg")],
    "imageCredits": [{"author":"Durova","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Scrunchy1.jpg"}],
    "stepImages": []
  },
  {
    "id": 13,
    "title": "Dekorēts foto rāmis",
    "category": "Foto dāvanas",
    "cost": "2–6 €",
    "materials": "Vienkāršs rāmis, krāsa, gliemežvāki vai pogas",
    "steps": [
      "Notīri rāmi",
      "nokrāso, ja nepieciešams",
      "izkārto dekorus",
      "pielīmē",
      "ievieto fotogrāfiju."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Handmade Embroidery photo Frame 🪡.jpg")],
    "imageCredits": [{"author":"Nihali Barman","license":"CC BY 4.0","url":"https://commons.wikimedia.org/wiki/File:Handmade_Embroidery_photo_Frame_%F0%9F%AA%A1.jpg"}],
    "stepImages": []
  },
  {
    "id": 14,
    "title": "Akmens ar laba vēlējumu",
    "category": "Dekori",
    "cost": "0,50–2 €",
    "materials": "Gluds akmens, akrila krāsas, otiņas, laka",
    "steps": [
      "Nomazgā akmeni",
      "ļauj nožūt",
      "uzkrāso simbolu vai vēlējumu",
      "pēc krāsas nožūšanas pārklāj ar piemērotu laku."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Love painted Rock.jpg")],
    "imageCredits": [{"author":"Hai1 Crafts","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Love_painted_Rock.jpg"}],
    "stepImages": []
  },
  {
    "id": 15,
    "title": "Papīra tauriņu virtene",
    "category": "Dekori",
    "cost": "1–3 €",
    "materials": "Krāsains papīrs, diegs, šķēres",
    "steps": [
      "Izgriez vienādus tauriņus",
      "saloki spārnus",
      "piestiprini pie diega",
      "izkārto virtenē."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Paper butterfly.jpg")],
    "imageCredits": [{"author":"Swethasakthivel","license":"CC0 1.0","url":"https://commons.wikimedia.org/wiki/File:Paper_butterfly.jpg"}],
    "stepImages": []
  },
  {
    "id": 16,
    "title": "Pašdarināta dāvanu kastīte",
    "category": "Iesaiņošana",
    "cost": "1–4 €",
    "materials": "Biezs kartons, lineāls, līme, lente",
    "steps": [
      "Pārnes kastītes šablonu uz kartona",
      "izgriez un ieloki malas",
      "salīmē",
      "pievieno lenti."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Valentine's day gift box.jpg")],
    "imageCredits": [{"author":"Olugold","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Valentine%27s_day_gift_box.jpg"}],
    "stepImages": []
  },
  {
    "id": 17,
    "title": "Adīts krūzes paliktnis",
    "category": "Šūšana",
    "cost": "2–5 €",
    "materials": "Bieza dzija, adāmadatas vai tamboradata",
    "steps": [
      "Izvēlies vienkāršu rakstu",
      "ada vai tamborē kvadrātu",
      "nostiprini pavedienus",
      "izgludini pēc dzijas kopšanas norādēm."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Coasterbox.jpg")],
    "imageCredits": [{"author":"Durova","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Coasterbox.jpg"}],
    "stepImages": []
  },
  {
    "id": 18,
    "title": "Tamborēts atslēgu piekariņš",
    "category": "Rotas",
    "cost": "1–4 €",
    "materials": "Dzija, tamboradata, pildījums, metāla riņķis",
    "steps": [
      "Notamborē nelielu formu",
      "piepildi, ja vajag",
      "aizver atvērumu",
      "piestiprini riņķi."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Rafflesia flower crochet.jpg")],
    "imageCredits": [{"author":"Enziee","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Rafflesia_flower_crochet.jpg"}],
    "stepImages": []
  },
  {
    "id": 19,
    "title": "Personalizēta krūze ar marķieri",
    "category": "Virtuve",
    "cost": "3–8 €",
    "materials": "Keramikas krūze, porcelāna marķieris",
    "steps": [
      "Notīri krūzi",
      "uzzīmē vienkāršu motīvu",
      "ļauj nožūt",
      "nostiprini krāsu atbilstoši marķiera instrukcijai."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("A coffee cup hand painted.jpg")],
    "imageCredits": [{"author":"Pixloom","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:A_coffee_cup_hand_painted.jpg"}],
    "stepImages": []
  },
  {
    "id": 20,
    "title": "Dabīgu materiālu vainadziņš",
    "category": "Dekori",
    "cost": "3–8 €",
    "materials": "Zariņi, aukla, kaltēti augi, stieple",
    "steps": [
      "Izveido pamatnes apli",
      "nostiprini zarus",
      "pievieno kaltētos augus",
      "izveido pakarināšanas cilpu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Flower wreath, Brockhagen.jpg")],
    "imageCredits": [{"author":"Gerda Arendt","license":"CC0 1.0","url":"https://commons.wikimedia.org/wiki/File:Flower_wreath,_Brockhagen.jpg"}],
    "stepImages": []
  },
  {
    "id": 21,
    "title": "Kaltētu ziedu grāmatzīme",
    "category": "Kartītes",
    "cost": "1–4 €",
    "materials": "Kaltēti ziedi, kartons, caurspīdīga plēve",
    "steps": [
      "Izvēlies plakanus kaltētus ziedus",
      "izkārto uz kartona",
      "pārklāj ar plēvi",
      "apgriez malas un pievieno lentīti."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Pressed flower.jpg")],
    "imageCredits": [{"author":"Geo Lightspeed7","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Pressed_flower.jpg"}],
    "stepImages": []
  },
  {
    "id": 22,
    "title": "Auklā ietīta vāze",
    "category": "Dekori",
    "cost": "2–6 €",
    "materials": "Stikla pudele, aukla, līme",
    "steps": [
      "Nomazgā pudeli",
      "uzklāj līmi nelielā posmā",
      "cieši aptin auklu",
      "noslēdz galu",
      "pievieno dekoru."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Valentine's Day bottle craft.jpg")],
    "imageCredits": [{"author":"Olugold","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Valentine%27s_Day_bottle_craft.jpg"}],
    "stepImages": []
  },
  {
    "id": 23,
    "title": "Paštaisīts vannas sāls",
    "category": "Pašaprūpe",
    "cost": "2–5 €",
    "materials": "Epsoma vai vannas sāls, trauks, kaltēti augi",
    "steps": [
      "Ievieto sāli tīrā traukā",
      "pievieno nelielu daudzumu kaltētu augu",
      "samaisi",
      "aizver un pievieno etiķeti."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Bath salts in mason jar with pink flowers and blue cosmetic bag (26214964983).jpg")],
    "imageCredits": [{"author":"Personal Creations","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Bath_salts_in_mason_jar_with_pink_flowers_and_blue_cosmetic_bag_(26214964983).jpg"}],
    "stepImages": []
  },
  {
    "id": 24,
    "title": "Dāvanu kuponu grāmatiņa",
    "category": "Papīra darbi",
    "cost": "0,50–2 €",
    "materials": "Papīrs, kartons, skavotājs, pildspalvas",
    "steps": [
      "Izgriez vienādas lapiņas",
      "uzraksti kuponu idejas",
      "sakārto",
      "sastiprini vienā malā",
      "izveido vāku."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Gutscheinkarten.jpg")],
    "imageCredits": [{"author":"joho345","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Gutscheinkarten.jpg"}],
    "stepImages": []
  },
  {
    "id": 25,
    "title": "Personalizēts atslēgu piekariņš no filca",
    "category": "Rotas",
    "cost": "1–4 €",
    "materials": "Filcs, diegs, adata, pildījums, riņķis",
    "steps": [
      "Izgriez divas vienādas formas",
      "izšuj dekoru",
      "sašuj malas, atstājot atvērumu",
      "piepildi",
      "aizšuj un piestiprini riņķi."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Key chain hand made.jpg")],
    "imageCredits": [{"author":"Priyamurugesan2306","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Key_chain_hand_made.jpg"}],
    "stepImages": []
  },
  {
    "id": 26,
    "title": "Mini sukulentu dāvana",
    "category": "Augi",
    "cost": "3–8 €",
    "materials": "Mazs pods, sukulents, augsne, dekoratīvi akmentiņi",
    "steps": [
      "Ieber podā drenāžas slāni",
      "pievieno sukulentu un augsni",
      "viegli nostiprini",
      "izrotā virskārtu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Cotyledon tomentosa (small) 01.jpg")],
    "imageCredits": [{"author":".Anja.","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Cotyledon_tomentosa_(small)_01.jpg"}],
    "stepImages": []
  },
  {
    "id": 27,
    "title": "Auduma maisiņš ar izšūtu iniciāli",
    "category": "Šūšana",
    "cost": "3–8 €",
    "materials": "Auduma maisiņš, izšūšanas diegs, adata",
    "steps": [
      "Uzzīmē iniciāli",
      "nostiprini audumu",
      "izšuj burtu ar vienkāršu dūrienu",
      "nostiprini diega galus."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Embroidered Tote bag.jpg")],
    "imageCredits": [{"author":"Striving tranquil","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Embroidered_Tote_bag.jpg"}],
    "stepImages": []
  },
  {
    "id": 28,
    "title": "Papīra zvaigžņu dekors",
    "category": "Dekori",
    "cost": "1–3 €",
    "materials": "Papīrs, šķēres, līme, diegs",
    "steps": [
      "Izgriez vienādas zvaigznes",
      "saloki pa vidu",
      "salīmē kopā vairākas daļas",
      "pievieno diegu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("PaperStar.jpg")],
    "imageCredits": [{"author":"Kate Ter Haar","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:PaperStar.jpg"}],
    "stepImages": []
  },
  {
    "id": 29,
    "title": "Koka karotes dekorēšana",
    "category": "Virtuve",
    "cost": "2–5 €",
    "materials": "Koka karote, pārtikai droša apdare vai roktura krāsa",
    "steps": [
      "Notīri karoti",
      "dekorē tikai rokturi ar piemērotu materiālu",
      "ļauj pilnībā nožūt",
      "ievēro apdares lietošanas norādes."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Yog'och qoshiq 7.png")],
    "imageCredits": [{"author":"AIDEPCUL","license":"CC BY 4.0","url":"https://commons.wikimedia.org/wiki/File:Yog%27och_qoshiq_7.png"}],
    "stepImages": []
  },
  {
    "id": 30,
    "title": "Draudzības aproce no diegiem",
    "category": "Rotas",
    "cost": "0,50–2 €",
    "materials": "Izšūšanas diegi, līmlente, šķēres",
    "steps": [
      "Sagriez vairākus diegus",
      "sasien mezglu",
      "nostiprini pie galda",
      "veido atkārtotus mezglus",
      "sasien galus."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [commonsImage("Beginning a friendship bracelet.jpg")],
    "imageCredits": [{"author":"Dicemanic","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Beginning_a_friendship_bracelet.jpg"}],
    "stepImages": []
  }
]
const categories=["Visas idejas","Dekori","Kartītes","Rotas","Foto dāvanas","Šūšana","Iesaiņošana","Papīra darbi","Augi","Virtuve"]

export default function Handmade(){
 const [query,setQuery]=useState('')
 const [category,setCategory]=useState('Visas idejas')
 const [selected,setSelected]=useState(null)
 const [step,setStep]=useState(0)
 const stepGalleryRef=useRef(null)
 useEffect(()=>{const el=stepGalleryRef.current?.children?.[step];el?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'start'})},[step,selected])
 const visible=useMemo(()=>crafts.filter(x=>(category==='Visas idejas'||x.category===category)&&(x.title+' '+x.description+' '+x.category).toLocaleLowerCase('lv').includes(query.toLocaleLowerCase('lv'))),[query,category])
 const open=x=>{setSelected(x);setStep(0);window.scrollTo({top:0,behavior:'smooth'})}
 const goStep=delta=>setStep(v=>Math.max(0,Math.min(selected.steps.length-1,v+delta)))
 return <main className="sj-handmade">
 {selected?<div className="sj-handmade-detail">
  <button type="button" className="sj-handmade-back" onClick={()=>setSelected(null)}><ArrowLeft size={16}/> Atpakaļ pie idejām</button>
  <section className="sj-handmade-detail-hero">
   {selected.images?.[0]?<><img src={selected.images[0]} alt={selected.title+' — gatavā darba fotogrāfija'}/>{selected.imageCredits?.[0]&&<a className="sj-handmade-photo-credit" href={selected.imageCredits[0].url} target="_blank" rel="noreferrer">Foto: {selected.imageCredits[0].author} · {selected.imageCredits[0].license}</a>}</>:<div className="sj-handmade-photo-pending"><Gift size={34}/><span>Gatavā darba fotogrāfija vēl jāpievieno</span></div>}
   <div className="sj-handmade-detail-shade"/>
   <div className="sj-handmade-detail-copy"><span>DĀVANAS PAŠU ROKĀM · {selected.category.toLocaleUpperCase('lv')}</span><h1>{selected.title}</h1><p>{selected.description}</p><div className="sj-handmade-meta"><span><Clock3 size={15}/> {selected.time||'Aptuveni 30–90 min'}</span><span>Izmaksas: {selected.cost}</span></div></div>
  </section>
  <section className="sj-handmade-tutorial">
   <div className="sj-handmade-tutorial-heading"><div><span className="sj-handmade-kicker">PAGATAVOŠANA SOLI PA SOLIM</span><h2>Kā pagatavot</h2></div><b>{String(step+1).padStart(2,'0')} <i>/ {String(selected.steps.length).padStart(2,'0')}</i></b></div>
   <div className="sj-handmade-step-gallery" ref={stepGalleryRef} onScroll={e=>{const el=e.currentTarget;const children=Array.from(el.children);const index=children.reduce((best,node,i)=>Math.abs(node.offsetLeft-el.scrollLeft)<Math.abs(children[best].offsetLeft-el.scrollLeft)?i:best,0);if(index!==step&&index>=0&&index<selected.steps.length)setStep(index)}}>
    {selected.steps.map((instruction,i)=><article className={'sj-handmade-step-card'+(step===i?' active':'')} key={i} onClick={()=>setStep(i)}>
     {selected.stepImages?.[i]?<img className="sj-handmade-step-photo" src={selected.stepImages[i]} alt={selected.title+' — '+(i+1)+'. pagatavošanas solis'}/>:<div className="sj-handmade-step-photo-pending"><Gift size={25}/><span>Šī soļa fotogrāfija vēl jāpievieno</span></div>}
     <div className="sj-handmade-step-copy"><span>{selected.title.toLocaleUpperCase('lv')} · {i+1}. SOLIS</span><p>{instruction}</p></div>
    </article>)}
   </div>
   <div className="sj-handmade-step-progress"><span style={{width:((step+1)/selected.steps.length*100)+'%'}}/></div>
   <div className="sj-handmade-step-controls"><button type="button" onClick={()=>goStep(-1)} disabled={step===0}><ArrowLeft size={15}/> Iepriekšējais</button><div>{selected.steps.map((_,i)=><button type="button" key={i} className={i===step?'active':''} onClick={()=>setStep(i)} aria-label={'Atvērt '+(i+1)+'. soli'}>{i+1}</button>)}</div><button type="button" onClick={()=>goStep(1)} disabled={step===selected.steps.length-1}>Nākamais <ArrowRight size={15}/></button></div>
  </section>
  <div className="sj-handmade-detail-grid">
   <section className="sj-handmade-panel"><span className="sj-handmade-kicker">SAGATAVO PIRMS SĀC</span><h2>Nepieciešamie materiāli</h2><ul className="sj-handmade-materials">{selected.materials.split(',').map((m,i)=><li key={i}><Check size={15}/>{m.trim()}</li>)}</ul><div className="sj-handmade-cost"><b>Aptuvenās izmaksas</b><strong>{selected.cost}</strong><small>Atkarīgas no izvēlētajiem materiāliem un tā, kas jau ir mājās.</small></div></section>
   <section className="sj-handmade-panel"><span className="sj-handmade-kicker">PILNA PAMĀCĪBA</span><h2>Pagatavošanas instrukcija</h2><ol>{selected.steps.map((s,i)=><li key={i} className={step===i?'current':''}><button type="button" onClick={()=>setStep(i)}><span>{String(i+1).padStart(2,'0')}</span><p>{s}</p></button></li>)}</ol></section>
  </div>
 </div>:<>
  <section className="sj-handmade-hero"><div className="sj-handmade-hero-copy"><span className="sj-handmade-kicker">RADOŠAS IDEJAS TAVIEM CILVĒKIEM</span><h1>Dāvanas <em>pašu rokām</em></h1><p>Atrodi iedvesmu, izveido ko īpašu un iepriecini savējos ar paša gatavotu dāvanu.</p><div className="sj-handmade-stats"><span><Gift size={15}/> 30 idejas</span><span><Sparkles size={15}/> Soli pa solim</span><span><Heart size={15}/> No sirds</span></div></div><div className="sj-handmade-hero-photo">{crafts[0].images?.[0]?<img src={crafts[0].images[0]} alt="Papīra ziedu pušķis"/>:<div className="sj-handmade-photo-pending">Dāvanas pašu rokām</div>}</div></section>
  <div className="sj-handmade-toolbar"><label><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Meklē dāvanu ideju…"/></label><div className="sj-handmade-filters">{categories.map(c=><button type="button" key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>
  <div className="sj-handmade-section-head"><div><span>IEDVESMOJIES UN RADI</span><h2>Dāvanu idejas</h2></div><small>{visible.length} no {crafts.length} idejām</small></div>
  <div className="sj-handmade-grid">{visible.map(x=><article className="sj-handmade-card" key={x.id}><button type="button" className="sj-handmade-card-image" onClick={()=>open(x)}>{x.images?.[0]?<><img src={x.images[0]} alt={x.title}/>{x.imageCredits?.[0]&&<small className="sj-handmade-card-credit">Foto: {x.imageCredits[0].author}</small>}</>:<div className="sj-handmade-card-photo-pending"><Gift size={25}/><span>Fotogrāfija tiek sagatavota</span></div>}<span><Gift size={13}/> {x.category}</span></button><div className="sj-handmade-card-copy"><small>{String(x.id).padStart(2,'0')} · {x.cost}</small><h3>{x.title}</h3><p>{x.description}</p><button type="button" onClick={()=>open(x)}>Apskatīt pagatavošanu <ArrowRight size={14}/></button></div></article>)}</div>
  {visible.length===0&&<div className="sj-handmade-empty">Nevienu ideju neatradām. Pamēģini citu meklēšanas vārdu.</div>}
 </>}
 </main>
}