
import { WeatherData } from '../types';

const TEIXEIRA_DE_FREITAS_COORDS = {
  lat: -17.5348,
  lon: -39.7423
};

export const fetchWeather = async (): Promise<WeatherData> => {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${TEIXEIRA_DE_FREITAS_COORDS.lat}&longitude=${TEIXEIRA_DE_FREITAS_COORDS.lon}&daily=temperature_2m_max,temperature_2m_min&timezone=America%2FSao_Paulo&forecast_days=1`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Falha ao obter dados meteorológicos');
  }
  
  const data = await response.json();
  const daily = data.daily;
  
  return {
    min: daily.temperature_2m_min[0],
    max: daily.temperature_2m_max[0],
    date: daily.time[0],
    city: "Teixeira de Freitas - BA"
  };
};
