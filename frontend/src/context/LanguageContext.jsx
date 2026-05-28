import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [translations, setTranslations] = useState({});
  const [loading, setLoading] = useState(true);
  const [currentLang, setCurrentLang] = useState('en');

  const fetchTranslations = async (lang) => {
    try {
      const response = await axios.get(`/api/get_translations?lang=${lang}`);
      setTranslations(response.data);
      setCurrentLang(lang);
    } catch (error) {
      console.error('Error fetching translations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTranslations('en');
  }, []);

  const changeLanguage = (lang) => {
    setLoading(true);
    fetchTranslations(lang);
  };

  return (
    <LanguageContext.Provider value={{ t: translations, currentLang, changeLanguage, loading }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
};
