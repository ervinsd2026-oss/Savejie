import React, { createContext, useContext, useEffect, useState } from 'react'

const LanguageContext = createContext({ language: 'lv', setLanguage: () => {}, t: value => value })

const translations = {
  lv: {},
  ru: {
    'Savējie ielādējas…':'Savējie загружается…',
    'Neizdevās pieslēgties serverim. Mēģini vēlreiz.':'Не удалось подключиться к серверу. Попробуйте ещё раз.',
    'Serveris atgrieza nepareizu atbildi. Lūdzu, mēģini vēlreiz.':'Сервер вернул неверный ответ. Попробуйте ещё раз.',
    'Pieprasījums neizdevās':'Не удалось выполнить запрос',
    'Serveris neapstiprināja konta izveidi. Mēģini vēlreiz.':'Сервер не подтвердил создание аккаунта. Попробуйте ещё раз.',
    'Radās kļūda.':'Произошла ошибка.',
    'TAVA PRIVĀTĀ KOPIENA':'ТВОЁ ЛИЧНОЕ СООБЩЕСТВО',
    'Tavi cilvēki.':'Твои люди.',
    'Tavi mirkļi.':'Твои моменты.',
    'Vieta, kur satikt savējos, dalīties ikdienā un saglabāt mirkļus, kas patiešām ir svarīgi.':'Место, где можно встречаться с близкими, делиться повседневной жизнью и сохранять действительно важные моменты.',
    'kopā ir labāk':'Вместе лучше',
    'Īsti cilvēki. Īsti mirkļi.':'Настоящие люди. Настоящие моменты.',
    'SAVI CILVĒKI. TAVA VIETA.':'ТВОИ ЛЮДИ. ТВОЁ МЕСТО.',
    'PIEVIENOJIES SAVĒJIEM':'ПРИСОЕДИНЯЙСЯ К SAVĒJIE',
    'PRIEKS TEVI REDZĒT':'РАДЫ ТЕБЯ ВИДЕТЬ',
    'Izveido savu kontu.':'Создай свой аккаунт.',
    'Esi atkal savējo lokā.':'Снова будь среди близких.',
    'Izveido kontu un esi tuvāk saviem cilvēkiem.':'Создай аккаунт и будь ближе к своим людям.',
    'Pieslēdzies, lai satiktu savus cilvēkus.':'Войди, чтобы встретиться со своими людьми.',
    'Vārds un uzvārds':'Имя и фамилия',
    'Tavs vārds':'Твоё имя',
    'Lietotājvārds':'Имя пользователя',
    'E-pasts':'Электронная почта',
    'Parole':'Пароль',
    'Paslēpt paroli':'Скрыть пароль',
    'Parādīt paroli':'Показать пароль',
    'Lūdzu, uzgaidi…':'Пожалуйста, подождите…',
    'Izveidot kontu':'Создать аккаунт',
    'Pieslēgties':'Войти',
    'Jau esi reģistrējies?':'Уже зарегистрированы?',
    'Vēl nav konta?':'Ещё нет аккаунта?',
    'Tavi cilvēki. Tavi mirkļi.':'Твои люди. Твои моменты.'
  },
  en: {
    'Savējie ielādējas…':'Loading Savējie…',
    'Neizdevās pieslēgties serverim. Mēģini vēlreiz.':'Could not connect to the server. Please try again.',
    'Serveris atgrieza nepareizu atbildi. Lūdzu, mēģini vēlreiz.':'The server returned an invalid response. Please try again.',
    'Pieprasījums neizdevās':'The request failed',
    'Serveris neapstiprināja konta izveidi. Mēģini vēlreiz.':'The server did not confirm account creation. Please try again.',
    'Radās kļūda.':'Something went wrong.',
    'TAVA PRIVĀTĀ KOPIENA':'YOUR PRIVATE COMMUNITY',
    'Tavi cilvēki.':'Your people.',
    'Tavi mirkļi.':'Your moments.',
    'Vieta, kur satikt savējos, dalīties ikdienā un saglabāt mirkļus, kas patiešām ir svarīgi.':'A place to meet your people, share everyday life, and keep the moments that truly matter.',
    'kopā ir labāk':'better together',
    'Īsti cilvēki. Īsti mirkļi.':'Real people. Real moments.',
    'SAVI CILVĒKI. TAVA VIETA.':'YOUR PEOPLE. YOUR PLACE.',
    'PIEVIENOJIES SAVĒJIEM':'JOIN SAVĒJIE',
    'PRIEKS TEVI REDZĒT':'GOOD TO SEE YOU',
    'Izveido savu kontu.':'Create your account.',
    'Esi atkal savējo lokā.':'You’re back with your people.',
    'Izveido kontu un esi tuvāk saviem cilvēkiem.':'Create an account and get closer to your people.',
    'Pieslēdzies, lai satiktu savus cilvēkus.':'Sign in to meet your people.',
    'Vārds un uzvārds':'Full name',
    'Tavs vārds':'Your name',
    'Lietotājvārds':'Username',
    'E-pasts':'Email',
    'Parole':'Password',
    'Paslēpt paroli':'Hide password',
    'Parādīt paroli':'Show password',
    'Lūdzu, uzgaidi…':'Please wait…',
    'Izveidot kontu':'Create account',
    'Pieslēgties':'Sign in',
    'Jau esi reģistrējies?':'Already registered?',
    'Vēl nav konta?':'Don’t have an account yet?',
    'Tavi cilvēki. Tavi mirkļi.':'Your people. Your moments.'
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = window.localStorage.getItem('savejie-language')
      return ['lv','ru','en'].includes(saved) ? saved : 'lv'
    } catch { return 'lv' }
  })
  useEffect(() => {
    try { window.localStorage.setItem('savejie-language', language) } catch {}
    document.documentElement.lang = language
  }, [language])
  const t = value => translations[language]?.[value] || value
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}
