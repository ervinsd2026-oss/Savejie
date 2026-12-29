import React, { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Search, Gift, Clock3, Heart, Sparkles } from 'lucide-react'
import './Handmade.css'

const crafts = [
  {
    "id": 1,
    "title": "Papīra rožu pušķis",
    "category": "Dekori",
    "cost": "2–5 €",
    "materials": "Krāsains papīrs, šķēres, līme, floristikas stieple",
    "steps": [
      "Izgriez ziedlapiņas",
      "viegli sarullē malas",
      "salīmē tās ap centru",
      "piestiprini kātiņu",
      "sakārto pušķī."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 26,
    "title": "Mini sukulentu dāvana",
    "category": "Augi",
    "cost": "3–8 €",
    "materials": "Mazs pods, sukulents, augsne, dekoratīvi akmentiņi",
    "steps": [
      "I ieber podā drenāžas slāni",
      "pievieno sukulentu un augsni",
      "viegli nostiprini",
      "izrotā virskārtu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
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
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 31,
    "title": "Dekoratīvs spilvena pārvalks bez šūšanas",
    "category": "Mājai",
    "cost": "3–8 €",
    "materials": "Audums, auduma līmlente vai mezglošanas strēmeles, spilvens",
    "steps": [
      "Izgriez audumu ar rezervi",
      "izveido malas",
      "sasien vai nostiprini ar auduma līmlenti",
      "ievieto spilvenu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 32,
    "title": "Gliemežvāku vēja zvaniņš",
    "category": "Dekori",
    "cost": "2–7 €",
    "materials": "Gliemežvāki, aukla, koka riņķis, līme",
    "steps": [
      "Sagatavo tīrus gliemežvākus",
      "uzmanīgi izveido caurumus vai pielīmē stiprinājumus",
      "saver auklās",
      "piestiprini pie riņķa."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 33,
    "title": "Krāsaina sāls slāņu burciņa",
    "category": "Dekori",
    "cost": "1–3 €",
    "materials": "Sāls, krīta gabaliņi vai droša krāsviela, stikla trauks",
    "steps": [
      "Sāli sadali traukos",
      "iekrāso nelielās porcijās",
      "ļauj izžūt",
      "ber slāņos tīrā burciņā."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 34,
    "title": "Origami sirsniņu virtene",
    "category": "Papīra darbi",
    "cost": "0,50–2 €",
    "materials": "Origami papīrs, diegs, adata",
    "steps": [
      "Saloki vairākas sirsniņas",
      "izveido nelielu stiprinājuma vietu",
      "saver uz diega",
      "sakārto virtenē."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 35,
    "title": "Personalizēts piezīmju blociņš",
    "category": "Papīra darbi",
    "cost": "1–4 €",
    "materials": "Papīrs, kartons, caurumotājs, aukla",
    "steps": [
      "Sagriez lapas vienādā izmērā",
      "izveido kartona vākus",
      "izdur caurumus",
      "sasien",
      "izrotā vāku."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 36,
    "title": "Kaltētu citrusaugļu dekors",
    "category": "Dekori",
    "cost": "2–5 €",
    "materials": "Apelsīni vai citroni, aukla, kanēļa standziņas",
    "steps": [
      "Sagriez citrusus plānās šķēlēs",
      "izžāvē zemā temperatūrā līdz pilnīgi sausiem",
      "atdzesē",
      "saver dekorā."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 37,
    "title": "Rokām apgleznots puķu pods",
    "category": "Augi",
    "cost": "2–6 €",
    "materials": "Māla pods, akrila krāsas, otiņas",
    "steps": [
      "Notīri podu",
      "uzklāj pamatkrāsu",
      "uzzīmē rakstu",
      "ļauj nožūt",
      "izmanto piemērotu aizsargpārklājumu ārpusē."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 38,
    "title": "Dzijas ziedu pušķītis",
    "category": "Dekori",
    "cost": "2–5 €",
    "materials": "Dzija, stieple, šķēres, zaļš papīrs",
    "steps": [
      "Izveido ziedu cilpas no dzijas",
      "nostiprini centrā",
      "pievieno stieples kātiņu",
      "aptin ar zaļu papīru."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 39,
    "title": "Mazu vēstuļu aploksnīšu komplekts",
    "category": "Papīra darbi",
    "cost": "1–3 €",
    "materials": "Krāsains papīrs, līme, pildspalva",
    "steps": [
      "Izgriez aplokšņu šablonus",
      "saloki malas",
      "salīmē",
      "uzraksti adresātam vai pievieno īsus vēlējumus."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 40,
    "title": "Personalizēta telefona aukliņa",
    "category": "Rotas",
    "cost": "2–6 €",
    "materials": "Pērlītes, izturīga aukla, telefona stiprinājuma cilpa",
    "steps": [
      "Izveido krāsu secību",
      "saver pērlītes",
      "nostiprini galus",
      "pievieno drošu telefona stiprinājumu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 41,
    "title": "Dekoratīvs spogulītis ar mozaīku",
    "category": "Dekori",
    "cost": "3–9 €",
    "materials": "Mazs spogulis, mozaīkas gabaliņi, piemērota līme",
    "steps": [
      "Izkārto mozaīku ap spoguļa rāmi",
      "pielīmē pa posmiem",
      "ļauj sacietēt",
      "notīri virsmu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 42,
    "title": "Dāvanu iesaiņojums no auduma",
    "category": "Iesaiņošana",
    "cost": "1–4 €",
    "materials": "Auduma kvadrāts, lente vai aukla",
    "steps": [
      "Izvēlies tīru auduma kvadrātu",
      "novieto dāvanu centrā",
      "saloki pretējos stūrus",
      "sasien dekoratīvā mezglā."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 43,
    "title": "Paštaisīta galda kartīte",
    "category": "Kartītes",
    "cost": "0,50–2 €",
    "materials": "Kartons, marķieris, zīmogs vai uzlīmes",
    "steps": [
      "Izgriez kartona taisnstūri",
      "saloki statīvā",
      "uzraksti vārdu",
      "izrotā ar vienkāršu motīvu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 44,
    "title": "Kaltētu ziedu attēls rāmītī",
    "category": "Foto dāvanas",
    "cost": "2–7 €",
    "materials": "Kaltēti ziedi, papīrs, rāmis, līme",
    "steps": [
      "Izvēlies kompozīciju",
      "piestiprini ziedus pie papīra",
      "ievieto rāmī",
      "aizver aizmuguri."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 45,
    "title": "Tamborēts paliktnis katlam",
    "category": "Šūšana",
    "cost": "2–6 €",
    "materials": "Bieza kokvilnas dzija, tamboradata",
    "steps": [
      "Notamborē ciešu apli vai kvadrātu",
      "veido pietiekamu biezumu",
      "nostiprini pavedienu",
      "pārbaudi, lai nav vaļīgu cilpu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 46,
    "title": "Personalizēta ūdens pudele ar uzlīmi",
    "category": "Ikdienai",
    "cost": "2–6 €",
    "materials": "Atkārtoti lietojama pudele, ūdensizturīga uzlīme",
    "steps": [
      "Notīri un nosusini pudeli",
      "uzlīmē izvēlēto dizainu",
      "izlīdzini burbuļus",
      "ievēro pudeles kopšanas norādes."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 47,
    "title": "Mazs galda organizators no kartona",
    "category": "Mājai",
    "cost": "1–4 €",
    "materials": "Biezs kartons, līme, lineāls, dekoratīvs papīrs",
    "steps": [
      "Izgriez pamatni un sānu sienas",
      "salīmē nodalījumus",
      "nostiprini stūrus",
      "aplīmē ar dekoratīvu papīru."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 48,
    "title": "Dabīga koka foto turētājs",
    "category": "Foto dāvanas",
    "cost": "1–5 €",
    "materials": "Neliels koka klucītis, krāsa, metāla stieple",
    "steps": [
      "Noslīpē koka virsmu",
      "nokrāso",
      "izveido stieples turētāju",
      "nostiprini to klucītī."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 49,
    "title": "Sirsniņu dekors no filca",
    "category": "Dekori",
    "cost": "1–3 €",
    "materials": "Filcs, diegs, adata, pildījums",
    "steps": [
      "Izgriez divas sirsniņas",
      "izšuj malas, atstājot atvērumu",
      "piepildi",
      "aizšuj",
      "pievieno lentīti."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 50,
    "title": "Paštaisīta dāvanu birka",
    "category": "Iesaiņošana",
    "cost": "0,50–2 €",
    "materials": "Kartons, aukla, caurumotājs, zīmogi",
    "steps": [
      "Izgriez birkas formu",
      "izveido caurumu",
      "uzraksti vēlējumu",
      "piesien auklu."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 51,
    "title": "Mini terārijs stikla traukā",
    "category": "Augi",
    "cost": "4–12 €",
    "materials": "Stikla trauks, drenāžas akmentiņi, augsne, piemēroti augi",
    "steps": [
      "Ievieto drenāžas slāni",
      "pievieno augsni",
      "iestādi mazus piemērotus augus",
      "viegli aplaisti un novieto atbilstošā gaismā."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 52,
    "title": "Rokām veidota māla rotu bļodiņa",
    "category": "Mājai",
    "cost": "3–8 €",
    "materials": "Gaisā cietējošs māls, rullītis, krāsa",
    "steps": [
      "Izrullē mālu",
      "izgriez apli",
      "ievieto bļodiņā, lai iegūtu formu",
      "ļauj pilnībā sacietēt",
      "dekorē."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  },
  {
    "id": 53,
    "title": "Svētku konfeti aploksne ar vēstuli",
    "category": "Papīra darbi",
    "cost": "1–3 €",
    "materials": "Aploksne, krāsains papīrs, šķēres, vēstule",
    "steps": [
      "Sagriez papīru mazās formās",
      "sagatavo personīgu vēstuli",
      "ievieto aploksnē",
      "pievieno konfeti un aizlīmē."
    ],
    "description": "Radoša, paša gatavota dāvana ar vienkāršiem materiāliem un personisku pieskārienu.",
    "images": [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1200&auto=format&fit=crop&q=85"
    ]
  }
]
const categories=['Visas idejas','Dekori','Kartītes','Rotas','Foto dāvanas','Šūšana','Papīra darbi','Iesaiņošana','Augi','Virtuve','Mājai','Pašaprūpe','Ikdienai']
export default function Handmade(){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('Visas idejas'),[selected,setSelected]=useState(null),[photo,setPhoto]=useState(0)
 const visible=useMemo(()=>crafts.filter(x=>(category==='Visas idejas'||x.category===category)&& (x.title+' '+x.description+' '+x.category).toLocaleLowerCase('lv').includes(query.toLocaleLowerCase('lv'))),[query,category])
 const open=x=>{setSelected(x);setPhoto(0);window.scrollTo({top:0,behavior:'smooth'})}
 return <main className="sj-handmade">
  {selected?<>
   <button className="sj-handmade-back" onClick={()=>setSelected(null)}><ArrowLeft size={16}/> Atpakaļ pie idejām</button>
   <section className="sj-handmade-detail-hero"><img src={selected.images[photo]} alt={selected.title+' — '+(photo+1)+'. attēls'}/><div className="sj-handmade-detail-shade"/><div className="sj-handmade-detail-copy"><span>DĀVANAS PAŠU ROKĀM · {selected.category.toLocaleUpperCase('lv')}</span><h1>{selected.title}</h1><p>{selected.description}</p><div className="sj-handmade-meta"><span><Gift size={15}/> Radoša dāvana</span><span><Clock3 size={15}/> Aptuveni 30–90 min</span><span>Izmaksas: {selected.cost}</span></div></div>
    <div className="sj-handmade-gallery"><button onClick={()=>setPhoto(v=>(v+selected.images.length-1)%selected.images.length)} aria-label="Iepriekšējais attēls"><ArrowLeft/></button><span>{photo+1} / {selected.images.length}</span><button onClick={()=>setPhoto(v=>(v+1)%selected.images.length)} aria-label="Nākamais attēls"><ArrowRight/></button></div>
   </section>
   <div className="sj-handmade-thumbs">{selected.images.map((src,i)=><button key={src+i} className={photo===i?'active':''} onClick={()=>setPhoto(i)}><img src={src} alt={'Galerijas attēls '+(i+1)}/><span>{i===selected.images.length-1?'Gatavais rezultāts':'Idejas iedvesma '+(i+1)}</span></button>)}</div>
   <div className="sj-handmade-detail-grid"><section className="sj-handmade-panel"><span className="sj-handmade-kicker">SAGATAVO</span><h2>Nepieciešamie materiāli</h2><p>{selected.materials}</p><div className="sj-handmade-cost"><b>Aptuvenās izmaksas</b><strong>{selected.cost}</strong><small>Atkarīgas no izvēlētajiem materiāliem un tā, kas jau ir mājās.</small></div></section><section className="sj-handmade-panel"><span className="sj-handmade-kicker">SOLI PA SOLIM</span><h2>Kā pagatavot</h2><ol>{selected.steps.map((s,i)=><li key={i}><span>{i+1}</span><p>{s}</p></li>)}</ol></section></div>
  </>:<>
   <section className="sj-handmade-hero"><div className="sj-handmade-hero-copy"><span className="sj-handmade-kicker">RADOŠAS IDEJAS TAVIEM CILVĒKIEM</span><h1>Dāvanas <em>pašu rokām</em></h1><p>Atrodi iedvesmu, izveido ko īpašu un iepriecini savējos ar paša gatavotu dāvanu.</p><div className="sj-handmade-stats"><span><Gift size={15}/> 50 idejas</span><span><Sparkles size={15}/> Vienkārši soļi</span><span><Heart size={15}/> No sirds</span></div></div><div className="sj-handmade-hero-photo"><img src={crafts[0].images[0]} alt="Radošu rokdarbu materiāli"/></div></section>
   <div className="sj-handmade-toolbar"><label><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Meklē dāvanu ideju…"/></label><div className="sj-handmade-filters">{categories.map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>
   <div className="sj-handmade-section-head"><div><span>IEDVESMOJIES UN RADI</span><h2>Dāvanu idejas</h2></div><small>{visible.length} no {crafts.length} idejām</small></div>
   <div className="sj-handmade-grid">{visible.map((x,i)=><article className="sj-handmade-card" key={x.id}><button className="sj-handmade-card-image" onClick={()=>open(x)}><img src={x.images[0]} alt={x.title}/><span><Gift size={13}/> {x.category}</span></button><div className="sj-handmade-card-copy"><small>{String(x.id).padStart(2,'0')} · {x.cost}</small><h3>{x.title}</h3><p>{x.description}</p><button onClick={()=>open(x)}>Apskatīt pagatavošanu <ArrowRight size={14}/></button></div></article>)}</div>
   {visible.length===0&&<div className="sj-handmade-empty">Nevienu ideju neatradām. Pamēģini citu meklēšanas vārdu.</div>}
  </>}
 </main>
}
