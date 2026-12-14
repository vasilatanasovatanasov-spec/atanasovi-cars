import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDocs
} from 'firebase/firestore';
import {
  Car,
  Wrench,
  Droplets,
  FileCheck,
  Plus,
  Search,
  Copy,
  Check,
  AlertTriangle,
  Package,
  Calendar,
  Gauge,
  Trash2,
  Edit3,
  X,
  RefreshCw,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Download,
  ArrowLeft,
  Archive,
  RotateCcw,
  Camera,
  LogOut,
  LogIn
} from 'lucide-react';

// ============================================================================
// IMAGE COMPRESSION HELPER (RESIZES & OPTIMIZES REAL CAR PHOTOS FOR FIRESTORE)
// ============================================================================
const compressImageFile = (file, maxWidth = 800, quality = 0.78) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// ============================================================================
// FIREBASE INITIALIZATION (ATANASOVI'S CARS PRODUCTION CONFIG)
// ============================================================================
const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: 'AIzaSyCD8Rk5LC2dJF9DVydvqXKqN5P8DvRkavg',
        authDomain: 'atanasovi-s-cars.firebaseapp.com',
        projectId: 'atanasovi-s-cars',
        storageBucket: 'atanasovi-s-cars.firebasestorage.app',
        messagingSenderId: '749746453850',
        appId: '1:749746453850:web:82661e68aadb742d45c763',
        measurementId: 'G-H6KLMCBPQF'
      };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'atanasovi-s-cars';

// ============================================================================
// INITIAL SEED DATA FROM USER'S GOOGLE SHEET (MAZDA 5 & HONDA JAZZ)
// ============================================================================
const SEED_VEHICLES = [
  {
    key: 'mazda5',
    make: 'MAZDA',
    model: '5',
    year: 2006,
    vin: 'JMZCR19F260101906',
    plate: 'PA 8070 BK',
    engine: '2.0 Petrol / LPG (146 bhp)',
    purchaseDate: '2022-08-05',
    purchasePriceEur: 2505.0,
    currentOdometer: 345000,
    color: '#F59E0B'
  },
  {
    key: 'hondajazz',
    make: 'HONDA',
    model: 'Jazz II',
    year: 2006,
    vin: 'LUCGE273063205715',
    plate: 'PA 4412 KM',
    engine: '1.2 Petrol (78 hp)',
    purchaseDate: '2024-09-22',
    purchasePriceEur: 1533.89,
    currentOdometer: 258000,
    color: '#06B6D4'
  }
];

const SEED_REPAIRS = [
  // MAZDA 5 RECORDS
  { vehicleKey: 'mazda5', category: 'Газова уредба', name: 'Газов инжекцион', brand: 'KME', qty: 1, position: '-', status: 'Монтирана', partsPriceEur: 766.94, laborPriceEur: 0, date: '2022-08-15', odometer: 205000, workshop: 'Сервиз', notes: 'Монтаж при покупка на автомобила' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Воден радиатор', brand: '-', qty: 1, position: 'Отпред', status: 'Монтирана', partsPriceEur: 102.26, laborPriceEur: 0, date: '2022-09-10', odometer: 207000, workshop: 'Сервиз', notes: 'Радиаторът имаше теч още при покупката на колата.' },
  { vehicleKey: 'mazda5', category: 'Купе и интериор', name: 'Заден капак (оборудван)', brand: 'OEM Втора употреба', qty: 1, position: 'Отзад', status: 'Монтирана', partsPriceEur: 20.45, laborPriceEur: 0, date: '2023-01-15', odometer: 212000, workshop: 'Вкъщи / Аз', notes: 'Сменен цял капак поради спукано задно стъкло. Цял капак втора употреба за 40 лв. Трябва само боя.' },
  { vehicleKey: 'mazda5', category: 'Електрика и осветление', name: 'Динамо (Алтернатор)', brand: '-', qty: 1, position: 'Двигателен отсек', status: 'Монтирана', partsPriceEur: 153.39, laborPriceEur: 0, date: '2023-03-16', odometer: 215000, workshop: 'Ауто1 Пазарджик', notes: 'Чисто ново динамо, закупено от Ауто1 (на околовръстното на Пазарджик).' },
  { vehicleKey: 'mazda5', category: 'Трансмисия и съединител', name: 'Комплект съединител', brand: 'LUK', qty: 1, position: '-', status: 'Монтирана', partsPriceEur: 240.31, laborPriceEur: 0, date: '2023-05-10', odometer: 218000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Спирачна система', name: 'Задни дискове и накладки', brand: 'FERODO', qty: 2, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 81.81, laborPriceEur: 0, date: '2023-06-01', odometer: 220000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Трансмисия и съединител', name: 'Лява полуоска', brand: '-', qty: 1, position: 'Предна лява', status: 'Монтирана', partsPriceEur: 127.82, laborPriceEur: 0, date: '2023-07-01', odometer: 222000, workshop: 'Сервиз', notes: 'Колата тресеше още при покупката.' },
  { vehicleKey: 'mazda5', category: 'Електрика и осветление', name: 'Акумулатор', brand: '-', qty: 1, position: '-', status: 'Монтирана', partsPriceEur: 61.36, laborPriceEur: 0, date: '2023-08-15', odometer: 224000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Спирачна система', name: 'Задни накладки', brand: 'METELLI', qty: 4, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 12.78, laborPriceEur: 0, date: '2023-09-10', odometer: 226000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Задни пружини', brand: '-', qty: 2, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 102.26, laborPriceEur: 0, date: '2023-10-05', odometer: 228000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Заден носач', brand: '-', qty: 1, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 86.92, laborPriceEur: 0, date: '2023-10-05', odometer: 228000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Задни тампони', brand: '-', qty: 2, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 66.47, laborPriceEur: 0, date: '2023-10-05', odometer: 228000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Гуми и джанти', name: 'Гуми - всесезонни', brand: 'DEBICA', qty: 4, position: 'Отпред и отзад', status: 'Монтирана', partsPriceEur: 286.32, laborPriceEur: 0, date: '2023-12-01', odometer: 233000, workshop: 'Гуми център', notes: '' },
  { vehicleKey: 'mazda5', category: 'Електрика и осветление', name: 'ЛЕД - къси светлини', brand: 'ALIEXPRESS', qty: 2, position: 'Отпред', status: 'Монтирана', partsPriceEur: 30.68, laborPriceEur: 0, date: '2024-01-03', odometer: 235000, workshop: 'Вкъщи / Аз', notes: 'От България цената беше около 180 лв. От Китай - 60 лв.' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Предни амортисьори (газови)', brand: 'KYB', qty: 2, position: 'Предна ос', status: 'Монтирана', partsPriceEur: 122.71, laborPriceEur: 0, date: '2024-06-17', odometer: 248000, workshop: 'Сервиз', notes: 'Газови амортисьори KYB' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Задни амортисьори (газови)', brand: 'KYB', qty: 2, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 81.81, laborPriceEur: 0, date: '2024-06-21', odometer: 248000, workshop: 'Сервиз', notes: 'Газови амортисьори KYB' },
  { vehicleKey: 'mazda5', category: 'Спирачна система', name: 'Предни дискове и накладки', brand: 'HELLA-PAGID', qty: 2, position: 'Предна ос', status: 'Монтирана', partsPriceEur: 102.26, laborPriceEur: 0, date: '2024-07-02', odometer: 249000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Гуми и джанти', name: 'Гуми - зимни', brand: 'RADAR', qty: 2, position: 'Предна ос', status: 'Монтирана', partsPriceEur: 63.91, laborPriceEur: 0, date: '2024-11-15', odometer: 262000, workshop: 'Гуми център', notes: '' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Запалителни свещи', brand: 'NGK', qty: 4, position: 'Двигател', status: 'Монтирана', partsPriceEur: 4.60, laborPriceEur: 0, date: '2024-12-11', odometer: 264000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Гарнитура на капак на клапани', brand: 'Victor Reinz', qty: 1, position: 'Двигател', status: 'Монтирана', partsPriceEur: 20.45, laborPriceEur: 0, date: '2024-12-30', odometer: 265000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Бобина 3-ти цилиндър', brand: 'BERU', qty: 1, position: 'Двигател', status: 'Монтирана', partsPriceEur: 26.59, laborPriceEur: 0, date: '2025-01-22', odometer: 267000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Спирачна система', name: 'Задни накладки', brand: 'ATE', qty: 4, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 35.79, laborPriceEur: 0, date: '2025-04-30', odometer: 274625, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Гуми и джанти', name: 'Зимни гуми (комплект)', brand: 'DEBICA FRIGO', qty: 4, position: 'Отпред и отзад', status: 'Монтирана', partsPriceEur: 322.63, laborPriceEur: 0, date: '2025-10-02', odometer: 294400, workshop: 'Гуми център', notes: '' },
  { vehicleKey: 'mazda5', category: 'Спирачна система', name: 'Задни накладки, тампон двигател и антифриз', brand: 'ATE', qty: 1, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 102.26, laborPriceEur: 0, date: '2025-10-08', odometer: 295000, workshop: 'При Ицо', notes: 'Обща цена на части + монтаж при майстор Ицо.' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Почистване на пита на парното', brand: 'Услуга', qty: 1, position: 'Купе', status: 'Монтирана', partsPriceEur: 0, laborPriceEur: 61.36, date: '2025-10-16', odometer: 295400, workshop: 'Автосервиз "Братя Чавдарови", Пазарджик', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Повдигащи тампони за пружини 35 мм', brand: 'DBK Dimitrov', qty: 2, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 33.23, laborPriceEur: 0, date: '2025-10-16', odometer: 295400, workshop: 'Сервиз "Monster" - Цецо', notes: 'Закупени на 16.10.2025, монтирани при Цецо на 21.01.2026.' },
  { vehicleKey: 'mazda5', category: 'Мултимедия и тунинг', name: 'Мултимедия + видео регистратор', brand: 'ESGOO', qty: 1, position: 'Купе', status: 'Монтирана', partsPriceEur: 112.48, laborPriceEur: 0, date: '2025-12-15', odometer: 304000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Лява биалетка', brand: 'Lemforder', qty: 1, position: 'Предна лява', status: 'Монтирана', partsPriceEur: 15.34, laborPriceEur: 0, date: '2025-12-26', odometer: 305000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Водна помпа', brand: 'AISIN', qty: 1, position: 'Двигател', status: 'Монтирана', partsPriceEur: 30.68, laborPriceEur: 0, date: '2026-01-03', odometer: 306000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Термостат', brand: 'MAZDA OEM', qty: 1, position: 'Двигател', status: 'Монтирана', partsPriceEur: 44.99, laborPriceEur: 0, date: '2026-01-03', odometer: 306000, workshop: 'Сервиз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Тампони стаб. щанга, преден ляв носач и монтаж подложки', brand: 'KAVO PARTS', qty: 1, position: 'Отпред и отзад', status: 'Монтирана', partsPriceEur: 122.71, laborPriceEur: 81.81, date: '2026-01-21', odometer: 307591, workshop: 'Сервиз "Monster" - Цецо', notes: 'Бърз ремонт. Много доволен! Части 240 лв (носач 200 лв) + труд 160 лв.' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Заден десен лагер-главина', brand: '-', qty: 1, position: 'Задна дясна', status: 'Монтирана', partsPriceEur: 25.56, laborPriceEur: 0, date: '2026-07-09', odometer: 328600, workshop: 'Вкъщи / Аз', notes: 'Труден ремонт - 3 дни.' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Вътрешно каре лява полуоска, тампон двигател, задни биалетки, масло скорости', brand: '-', qty: 1, position: 'Отпред и отзад', status: 'Монтирана', partsPriceEur: 143.16, laborPriceEur: 0, date: '2026-08-19', odometer: 334300, workshop: 'Сервиз "Monster" - Цецо', notes: 'Отново много доволен - много бързи и коректни. Представя документи и дава адекватни съвети.' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Тампон на преден десен носач', brand: '-', qty: 1, position: 'Предна дясна', status: 'Монтирана', partsPriceEur: 56.24, laborPriceEur: 0, date: '2026-09-15', odometer: 339000, workshop: 'Сервиз "Monster" - Цецо', notes: '' },
  { vehicleKey: 'mazda5', category: 'Двигател и охладителна система', name: 'Тампон двигател (горен, десен, голям)', brand: '-', qty: 1, position: 'Предна дясна', status: 'Монтирана', partsPriceEur: 15.34, laborPriceEur: 0, date: '2026-09-15', odometer: 339000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Трансмисия и съединител', name: 'Дясна полуоска', brand: 'NTY', qty: 1, position: 'Предна дясна', status: 'Монтирана', partsPriceEur: 51.13, laborPriceEur: 0, date: '2026-11-15', odometer: 345000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'mazda5', category: 'Ходова част и окачване', name: 'Десен лагер главина', brand: 'SKF', qty: 1, position: 'Предна дясна', status: 'Закупена – на склад', partsPriceEur: 21.47, laborPriceEur: 0, date: '2026-12-01', odometer: 345000, workshop: 'На склад (чака монтаж)', notes: 'Закупен и готов за монтаж.' },

  // HONDA JAZZ RECORDS
  { vehicleKey: 'hondajazz', category: 'Купе и интериор', name: 'Нова боя', brand: 'RAL 3015', qty: 1, position: 'Цялостно', status: 'Монтирана', partsPriceEur: 112.49, laborPriceEur: 0, date: '2024-10-05', odometer: 242000, workshop: 'Бояджия', notes: 'Цвят RAL 3015' },
  { vehicleKey: 'hondajazz', category: 'Ходова част и окачване', name: 'Лагер-главина (заден ляв)', brand: 'MOOG', qty: 1, position: 'Задна лява', status: 'Монтирана', partsPriceEur: 30.68, laborPriceEur: 0, date: '2025-02-08', odometer: 247000, workshop: 'Вкъщи / Аз', notes: '' },
  { vehicleKey: 'hondajazz', category: 'Спирачна система', name: 'Дискове и накладки (предни и задни)', brand: 'FERODO / Metelli', qty: 1, position: 'Отпред и отзад', status: 'Монтирана', partsPriceEur: 115.04, laborPriceEur: 0, date: '2025-08-19', odometer: 249000, workshop: 'Вкъщи / Аз', notes: 'Накладки FERODO, дискове Metelli' },
  { vehicleKey: 'hondajazz', category: 'Ходова част и окачване', name: 'Предни биалетки', brand: '-', qty: 2, position: 'Предна ос', status: 'Монтирана', partsPriceEur: 46.02, laborPriceEur: 0, date: '2025-09-10', odometer: 249500, workshop: 'При Ицо', notes: '' },
  { vehicleKey: 'hondajazz', category: 'Ходова част и окачване', name: 'Заден мост (чисто нов)', brand: 'NTY', qty: 1, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 270.00, laborPriceEur: 0, date: '2026-04-27', odometer: 252000, workshop: 'Вкъщи / Аз', notes: 'Чисто нов заден мост NTY, монтиран у нас.' },
  { vehicleKey: 'hondajazz', category: 'Ходова част и окачване', name: 'Задни лагери-главини', brand: 'MOOG', qty: 2, position: 'Задна ос', status: 'Монтирана', partsPriceEur: 60.00, laborPriceEur: 0, date: '2026-04-27', odometer: 252000, workshop: 'Вкъщи / Аз', notes: 'Монтирани заедно с новия заден мост.' }
];

const SEED_SERVICES = [
  // MAZDA 5 SERVICES
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър', 'Филтър купе', 'Газови филтри (2 бр.)'], oilBrand: '5W40', priceEur: 56.24, date: '2024-05-25', odometer: 245000, nextOdometer: 260000, notes: '100 лв. масло+филтри + 10 лв. газови филтри' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър'], oilBrand: '5W40', priceEur: 35.79, date: '2024-12-23', odometer: 265000, nextOdometer: 280000, notes: '70 лв.' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър', 'Филтър купе'], oilBrand: '5W40', priceEur: 42.04, date: '2025-05-23', odometer: 277000, nextOdometer: 287000, notes: 'Масло 49.58, м. филтър 8.53, в. филтър 10.43, ф. купе 13.69 лв.' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър'], oilBrand: '5W40', priceEur: 51.13, date: '2025-09-15', odometer: 292000, nextOdometer: 302000, notes: '100 лв.' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър'], oilBrand: '5W40', priceEur: 38.35, date: '2025-12-05', odometer: 302000, nextOdometer: 312000, notes: '75 лв.' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър', 'Филтър купе'], oilBrand: '5W40', priceEur: 61.36, date: '2026-04-10', odometer: 317000, nextOdometer: 330000, notes: '120 лв.' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър'], oilBrand: 'Castrol 5W40 Gold', priceEur: 76.00, date: '2026-08-14', odometer: 334000, nextOdometer: 345000, notes: '' },
  { vehicleKey: 'mazda5', items: ['Масло', 'Маслен филтър', 'Въздушен филтър'], oilBrand: 'Eneos 5W40', priceEur: 80.00, date: '2026-10-04', odometer: 340000, nextOdometer: 350000, notes: '' },

  // HONDA JAZZ SERVICES
  { vehicleKey: 'hondajazz', items: ['Масло', 'Маслен филтър', 'Въздушен филтър', 'Филтър купе'], oilBrand: '5W40', priceEur: 35.00, date: '2024-09-25', odometer: 241500, nextOdometer: 250500, notes: 'Първо обслужване след покупка' },
  { vehicleKey: 'hondajazz', items: ['Масло', 'Маслен филтър', 'Въздушен филтър', 'Филтър купе'], oilBrand: '5W40', priceEur: 35.00, date: '2026-03-07', odometer: 250500, nextOdometer: 258000, notes: '' },
  { vehicleKey: 'hondajazz', items: ['Масло', 'Маслен филтър', 'Въздушен филтър'], oilBrand: 'Total 5W40', priceEur: 45.00, date: '2026-10-05', odometer: 258000, nextOdometer: 268000, notes: 'Total 5W40' }
];

const SEED_DOCUMENTS = [
  { vehicleKey: 'mazda5', type: 'Гражданска отговорност', provider: 'Булстрад / ДЗИ', policyNumber: 'BG/02/1260048921', validFrom: '2026-08-05', validTo: '2027-08-05', priceEur: 145.00, notes: 'Годишна полица + зелена карта' },
  { vehicleKey: 'mazda5', type: 'ГТП (Технически преглед)', provider: 'СБА Пазарджик', policyNumber: 'GTP-2026-88412', validFrom: '2026-08-06', validTo: '2027-08-06', priceEur: 45.00, notes: 'Еко категория 3 + преглед газова уредба' },
  { vehicleKey: 'mazda5', type: 'Годишна Винетка', provider: 'BGTOLL', policyNumber: 'VIG-2602109941', validFrom: '2026-02-10', validTo: '2027-02-09', priceEur: 49.59, notes: 'Електронна винетка 97 лв.' },
  { vehicleKey: 'mazda5', type: 'Годишен данък МПС', provider: 'Община Пазарджик', policyNumber: 'TAX-2026-PA8070', validFrom: '2026-01-01', validTo: '2026-12-31', priceEur: 62.00, notes: 'Платен с 5% отстъпка' },
  { vehicleKey: 'hondajazz', type: 'Гражданска отговорност', provider: 'Алианц', policyNumber: 'BG/04/1260091124', validFrom: '2026-09-22', validTo: '2027-09-22', priceEur: 128.00, notes: 'Годишна полица' },
  { vehicleKey: 'hondajazz', type: 'ГТП (Технически преглед)', provider: 'Пункт ГТП', policyNumber: 'GTP-2026-91204', validFrom: '2026-09-23', validTo: '2027-09-23', priceEur: 40.00, notes: 'Еко категория 3' },
  { vehicleKey: 'hondajazz', type: 'Годишна Винетка', provider: 'BGTOLL', policyNumber: 'VIG-2609254410', validFrom: '2026-09-25', validTo: '2027-09-24', priceEur: 49.59, notes: 'Електронна винетка 97 лв.' }
];

const REPAIR_CATEGORIES = [
  'Ходова част и окачване',
  'Спирачна система',
  'Двигател и охладителна система',
  'Трансмисия и съединител',
  'Газова уредба',
  'Гуми и джанти',
  'Електрика и осветление',
  'Купе и интериор',
  'Мултимедия и тунинг'
];

const POSITIONS = [
  '-',
  'Отпред',
  'Отзад',
  'Предна ос',
  'Задна ос',
  'Предна лява',
  'Предна дясна',
  'Задна лява',
  'Задна дясна',
  'Отпред и отзад',
  'Двигател',
  'Купе',
  'Цялостно'
];

const SERVICE_ITEMS_OPTIONS = [
  'Масло',
  'Маслен филтър',
  'Въздушен филтър',
  'Филтър купе',
  'Горивен филтър',
  'Газови филтри (2 бр.)',
  'Антифриз',
  'Свещи',
  'Спирачна течност',
  'Масло скорости'
];

const DOC_TYPES = [
  'Гражданска отговорност',
  'ГТП (Технически преглед)',
  'Годишна Винетка',
  'Годишен данък МПС',
  'Автокаско',
  'Пожарогасител / Аптечка'
];

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Data Collections
  const [vehicles, setVehicles] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [services, setServices] = useState([]);
  const [documents, setDocuments] = useState([]);

  // UI & Filter States
  const [selectedVehicleId, setSelectedVehicleId] = useState(null); // null = Home Garage View
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | repairs | services | documents
  const [showSoldVehicles, setShowSoldVehicles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [copiedVin, setCopiedVin] = useState(null);

  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState('repair'); // repair | service | document
  const [lockModalTab, setLockModalTab] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [installModalRepair, setInstallModalRepair] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Toast Notification
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const openDedicatedModal = (type, itemToEdit = null, locked = true) => {
    setEditingItem(itemToEdit);
    setAddModalTab(type);
    setLockModalTab(locked);
    setIsAddModalOpen(true);
  };

  // ==========================================================================
  // 1. AUTHENTICATION BOOTSTRAP (GOOGLE SIGN-IN IN PROD / TOKEN IN SANDBOX)
  // ==========================================================================
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        }
      } catch (err) {
        console.error('Firebase Auth error:', err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In error:', err);
      setAuthError('Неуспешен вход с Google. Провери дали Google Auth е включен във Firebase Console.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSelectedVehicleId(null);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // ==========================================================================
  // 2. INITIAL SEED CHECK & REALTIME FIRESTORE LISTENERS
  // ==========================================================================
  useEffect(() => {
    if (!user) return;

    const vehiclesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'vehicles');
    const repairsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'repairs');
    const servicesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'services');
    const docsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'documents');

    let isMounted = true;

    const seedIfEmpty = async () => {
      try {
        const snap = await getDocs(vehiclesRef);
        if (snap.empty && isMounted) {
          setSeeding(true);
          const keyToId = {};

          for (const v of SEED_VEHICLES) {
            const { key, ...vData } = v;
            const docRef = await addDoc(vehiclesRef, {
              ...vData,
              createdAt: new Date().toISOString()
            });
            keyToId[key] = docRef.id;
          }

          for (const r of SEED_REPAIRS) {
            const { vehicleKey, ...rData } = r;
            await addDoc(repairsRef, {
              ...rData,
              vehicleId: keyToId[vehicleKey],
              createdAt: new Date().toISOString()
            });
          }

          for (const s of SEED_SERVICES) {
            const { vehicleKey, ...sData } = s;
            await addDoc(servicesRef, {
              ...sData,
              vehicleId: keyToId[vehicleKey],
              createdAt: new Date().toISOString()
            });
          }

          for (const d of SEED_DOCUMENTS) {
            const { vehicleKey, ...dData } = d;
            await addDoc(docsRef, {
              ...dData,
              vehicleId: keyToId[vehicleKey],
              createdAt: new Date().toISOString()
            });
          }

          if (isMounted) {
            setSeeding(false);
            showToast('Данните за Mazda 5 и Honda Jazz са заредени успешно!');
          }
        }
      } catch (err) {
        console.error('Seed check error:', err);
        if (isMounted) setSeeding(false);
      }
    };

    seedIfEmpty();

    const unsubVehicles = onSnapshot(
      vehiclesRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setVehicles(list);
        setLoading(false);
      },
      (err) => {
        console.error('Vehicles listener error:', err);
        setLoading(false);
      }
    );

    const unsubRepairs = onSnapshot(
      repairsRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setRepairs(list);
      },
      (err) => console.error('Repairs listener error:', err)
    );

    const unsubServices = onSnapshot(
      servicesRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setServices(list);
      },
      (err) => console.error('Services listener error:', err)
    );

    const unsubDocs = onSnapshot(
      docsRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.validTo || '').localeCompare(b.validTo || ''));
        setDocuments(list);
      },
      (err) => console.error('Docs listener error:', err)
    );

    return () => {
      isMounted = false;
      unsubVehicles();
      unsubRepairs();
      unsubServices();
      unsubDocs();
    };
  }, [user]);

  // ==========================================================================
  // 3. FORMATTING HELPERS & DERIVED DATA
  // ==========================================================================
  const formatPrice = (eurVal) => {
    const num = Number(eurVal) || 0;
    return `€${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const formatKm = (kmVal) => {
    if (!kmVal && kmVal !== 0) return '—';
    return `${Number(kmVal).toLocaleString('bg-BG')} км`;
  };

  const activeVehicles = useMemo(
    () => vehicles.filter((v) => v.status !== 'sold'),
    [vehicles]
  );

  const soldVehicles = useMemo(
    () => vehicles.filter((v) => v.status === 'sold'),
    [vehicles]
  );

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  const vehicleMap = useMemo(() => {
    const map = {};
    vehicles.forEach((v) => {
      map[v.id] = v;
    });
    return map;
  }, [vehicles]);

  const filteredRepairsByVehicle = useMemo(() => {
    if (!selectedVehicleId) return [];
    return repairs.filter((r) => r.vehicleId === selectedVehicleId);
  }, [repairs, selectedVehicleId]);

  const filteredServicesByVehicle = useMemo(() => {
    if (!selectedVehicleId) return [];
    return services.filter((s) => s.vehicleId === selectedVehicleId);
  }, [services, selectedVehicleId]);

  const filteredDocsByVehicle = useMemo(() => {
    if (!selectedVehicleId) return [];
    return documents.filter((d) => d.vehicleId === selectedVehicleId);
  }, [documents, selectedVehicleId]);

  const searchedRepairs = useMemo(() => {
    return filteredRepairsByVehicle.filter((r) => {
      if (filterCategory !== 'all' && r.category !== filterCategory) return false;
      if (filterStatus !== 'all' && r.status !== filterStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.name} ${r.brand} ${r.category} ${r.workshop} ${r.notes} ${r.position}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filteredRepairsByVehicle, filterCategory, filterStatus, searchQuery]);

  // ==========================================================================
  // 4. ANALYTICS & REMINDERS CALCULATIONS
  // ==========================================================================
  const stats = useMemo(() => {
    const partsTotalEur = filteredRepairsByVehicle.reduce(
      (sum, r) => sum + (Number(r.partsPriceEur) || 0),
      0
    );
    const laborTotalEur = filteredRepairsByVehicle.reduce(
      (sum, r) => sum + (Number(r.laborPriceEur) || 0),
      0
    );
    const repairsTotalEur = partsTotalEur + laborTotalEur;
    const servicesTotalEur = filteredServicesByVehicle.reduce(
      (sum, s) => sum + (Number(s.priceEur) || 0),
      0
    );
    const docsTotalEur = filteredDocsByVehicle.reduce(
      (sum, d) => sum + (Number(d.priceEur) || 0),
      0
    );

    const maintenanceGrandTotalEur = repairsTotalEur + servicesTotalEur + docsTotalEur;
    const purchaseTotalEur = Number(selectedVehicle?.purchasePriceEur) || 0;
    const totalInvestmentEur = purchaseTotalEur + maintenanceGrandTotalEur;

    const byCategory = {};
    filteredRepairsByVehicle.forEach((r) => {
      const cat = r.category || 'Други';
      byCategory[cat] =
        (byCategory[cat] || 0) + (Number(r.partsPriceEur) || 0) + (Number(r.laborPriceEur) || 0);
    });
    if (servicesTotalEur > 0) {
      byCategory['Периодично обслужване (Масла и филтри)'] = servicesTotalEur;
    }
    if (docsTotalEur > 0) {
      byCategory['Документи, ГО, ГТП и данъци'] = docsTotalEur;
    }
    const sortedCategories = Object.entries(byCategory)
      .map(([name, eur]) => ({ name, eur }))
      .sort((a, b) => b.eur - a.eur);

    const byYear = {};
    const addYearVal = (dateStr, eur) => {
      if (!dateStr || !eur) return;
      const yr = String(dateStr).slice(0, 4);
      if (yr.length === 4) {
        byYear[yr] = (byYear[yr] || 0) + eur;
      }
    };
    filteredRepairsByVehicle.forEach((r) =>
      addYearVal(r.date, (Number(r.partsPriceEur) || 0) + (Number(r.laborPriceEur) || 0))
    );
    filteredServicesByVehicle.forEach((s) => addYearVal(s.date, Number(s.priceEur) || 0));
    filteredDocsByVehicle.forEach((d) => addYearVal(d.validFrom, Number(d.priceEur) || 0));

    const sortedYears = Object.entries(byYear)
      .map(([year, eur]) => ({ year, eur }))
      .sort((a, b) => b.year.localeCompare(a.year));

    const inStockParts = filteredRepairsByVehicle.filter(
      (r) => r.status === 'Закупена – на склад'
    );

    return {
      partsTotalEur,
      laborTotalEur,
      repairsTotalEur,
      servicesTotalEur,
      docsTotalEur,
      maintenanceGrandTotalEur,
      purchaseTotalEur,
      totalInvestmentEur,
      sortedCategories,
      sortedYears,
      inStockParts
    };
  }, [
    selectedVehicle,
    filteredRepairsByVehicle,
    filteredServicesByVehicle,
    filteredDocsByVehicle
  ]);

  const serviceAlerts = useMemo(() => {
    if (!selectedVehicle || filteredServicesByVehicle.length === 0) return [];
    const latestWithTarget = filteredServicesByVehicle.find((s) => Number(s.nextOdometer) > 0);
    if (!latestWithTarget) return [];
    const remainingKm =
      Number(latestWithTarget.nextOdometer) - (Number(selectedVehicle.currentOdometer) || 0);
    return [
      {
        vehicle: selectedVehicle,
        remainingKm,
        isOverdue: remainingKm <= 0,
        isUrgent: remainingKm > 0 && remainingKm <= 1500
      }
    ];
  }, [selectedVehicle, filteredServicesByVehicle]);

  const documentAlerts = useMemo(() => {
    const today = new Date();
    return filteredDocsByVehicle
      .map((d) => {
        const expiry = new Date(d.validTo);
        const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
        return { ...d, diffDays, isExpired: diffDays < 0 };
      })
      .filter((d) => d.diffDays <= 30);
  }, [filteredDocsByVehicle]);

  // ==========================================================================
  // 5. CRUD & ACTION HANDLERS
  // ==========================================================================
  const handleCopyVin = (vin) => {
    if (!vin) return;
    navigator.clipboard?.writeText(vin);
    setCopiedVin(vin);
    showToast(`VIN номерът (${vin}) е копиран!`);
    setTimeout(() => setCopiedVin(null), 2000);
  };

  const syncVehicleOdometerIfHigher = async (vehId, newOdo) => {
    const odo = Number(newOdo);
    if (!vehId || !odo || !user) return;
    const veh = vehicleMap[vehId];
    if (veh && odo > (Number(veh.currentOdometer) || 0)) {
      const vehRef = doc(db, 'artifacts', appId, 'users', user.uid, 'vehicles', vehId);
      await updateDoc(vehRef, { currentOdometer: odo });
    }
  };

  const handleSaveRecord = async (type, payload, editId = null) => {
    if (!user) return;
    const colName =
      type === 'repair' ? 'repairs' : type === 'service' ? 'services' : 'documents';
    try {
      if (editId) {
        const ref = doc(db, 'artifacts', appId, 'users', user.uid, colName, editId);
        await updateDoc(ref, { ...payload, updatedAt: new Date().toISOString() });
        showToast('Записът е обновен успешно!');
      } else {
        const colRef = collection(db, 'artifacts', appId, 'users', user.uid, colName);
        await addDoc(colRef, { ...payload, createdAt: new Date().toISOString() });
        showToast('Новият запис е добавен!');
      }

      if (payload.odometer) {
        await syncVehicleOdometerIfHigher(payload.vehicleId, payload.odometer);
      }

      setIsAddModalOpen(false);
      setEditingItem(null);
      setLockModalTab(false);
    } catch (err) {
      console.error('Save error:', err);
      showToast('Грешка при запазване в базата данни.', 'error');
    }
  };

  const handleDeleteRecord = (colName, id, label) => {
    setConfirmDialog({
      title: 'Потвърждение за изтриване',
      message: `Сигурни ли сте, че искате да изтриете „${label}“?`,
      confirmLabel: 'Изтрий',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, colName, id));
          showToast('Записът е изтрит.');
        } catch (err) {
          console.error('Delete error:', err);
          showToast('Грешка при изтриване.', 'error');
        } finally {
          setConfirmDialog(null);
        }
      }
    });
  };

  const handleSaveVehicle = async (vehicleData) => {
    if (!user) return;
    try {
      const vehiclesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'vehicles');
      const created = await addDoc(vehiclesRef, {
        ...vehicleData,
        status: 'active',
        createdAt: new Date().toISOString()
      });
      setIsVehicleModalOpen(false);
      setSelectedVehicleId(created.id);
      setActiveTab('dashboard');
      showToast(`${vehicleData.make} ${vehicleData.model} е добавен в гаража!`);
    } catch (err) {
      console.error('Add vehicle error:', err);
      showToast('Грешка при добавяне на автомобил.', 'error');
    }
  };

  const handleUploadVehiclePhoto = async (vehId, file) => {
    if (!user || !vehId || !file) return;
    try {
      const compressed = await compressImageFile(file, 850, 0.8);
      const vehRef = doc(db, 'artifacts', appId, 'users', user.uid, 'vehicles', vehId);
      await updateDoc(vehRef, { photoUrl: compressed });
      showToast('Снимката на автомобила е обновена!');
    } catch (err) {
      console.error('Photo upload error:', err);
      showToast('Грешка при качване на снимката.', 'error');
    }
  };

  const handleToggleVehicleSold = (veh) => {
    const isCurrentlySold = veh.status === 'sold';
    setConfirmDialog({
      title: isCurrentlySold ? 'Връщане в активния гараж' : 'Маркиране като продаден / неактивен',
      message: isCurrentlySold
        ? `Искате ли да върнете ${veh.make} ${veh.model} обратно на началния екран на гаража?`
        : `Сигурни ли сте, че искате да маркирате ${veh.make} ${veh.model} като продаден/неактивен? Автомобилът ще бъде преместен в архива, но цялата му история остава запазена.`,
      confirmLabel: isCurrentlySold ? 'Върни в гаража' : 'Маркирай като продаден',
      confirmVariant: isCurrentlySold ? 'emerald' : 'rose',
      onConfirm: async () => {
        try {
          const vehRef = doc(db, 'artifacts', appId, 'users', user.uid, 'vehicles', veh.id);
          await updateDoc(vehRef, {
            status: isCurrentlySold ? 'active' : 'sold',
            soldDate: isCurrentlySold ? null : new Date().toISOString().slice(0, 10)
          });
          if (!isCurrentlySold) {
            setSelectedVehicleId(null);
          }
          showToast(
            isCurrentlySold
              ? `${veh.make} ${veh.model} отново е активен в гаража.`
              : `${veh.make} ${veh.model} е преместен в архива.`
          );
        } catch (err) {
          console.error('Toggle sold error:', err);
          showToast('Грешка при промяна на статуса.', 'error');
        } finally {
          setConfirmDialog(null);
        }
      }
    });
  };

  const handleInstallStockPart = async (repairId, details) => {
    if (!user) return;
    try {
      const ref = doc(db, 'artifacts', appId, 'users', user.uid, 'repairs', repairId);
      await updateDoc(ref, {
        status: 'Монтирана',
        date: details.date,
        odometer: Number(details.odometer) || 0,
        laborPriceEur: Number(details.laborPriceEur) || 0,
        workshop: details.workshop || 'Вкъщи / Аз',
        notes: details.notes || ''
      });
      if (details.odometer) {
        await syncVehicleOdometerIfHigher(details.vehicleId, details.odometer);
      }
      setInstallModalRepair(null);
      showToast('Частта е отбелязана като монтирана!');
    } catch (err) {
      console.error('Install part error:', err);
      showToast('Грешка при обновяване на частта.', 'error');
    }
  };

  const handleRenewDocument = (docItem) => {
    const nextFrom = docItem.validTo || new Date().toISOString().slice(0, 10);
    const d = new Date(nextFrom);
    d.setFullYear(d.getFullYear() + 1);
    const nextTo = d.toISOString().slice(0, 10);

    openDedicatedModal(
      'document',
      {
        vehicleId: docItem.vehicleId,
        type: docItem.type,
        provider: docItem.provider,
        policyNumber: '',
        validFrom: nextFrom,
        validTo: nextTo,
        priceEur: docItem.priceEur,
        notes: docItem.notes
      },
      true
    );
  };

  const handleQuickOdometerUpdate = async (vehId, newKm) => {
    if (!user || !vehId || !newKm) return;
    try {
      const vehRef = doc(db, 'artifacts', appId, 'users', user.uid, 'vehicles', vehId);
      await updateDoc(vehRef, { currentOdometer: Number(newKm) });
      showToast(`Пробегът е обновен на ${Number(newKm).toLocaleString('bg-BG')} км!`);
    } catch (err) {
      console.error('Odometer update error:', err);
      showToast('Грешка при обновяване на пробега.', 'error');
    }
  };

  const handleExportBackup = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      vehicles,
      repairs,
      services,
      documents
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atanasovi-garage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Резервното копие (JSON) е изтеглено!');
  };

  // ==========================================================================
  // 6. LOADING & GOOGLE LOGIN SCREEN
  // ==========================================================================
  if (loading || seeding) {
    return (
      <div className="min-h-screen bg-[#0D1117] text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center mb-4 animate-pulse">
          <Car className="w-8 h-8 text-amber-400" />
        </div>
        <h2 className="text-xl font-bold tracking-wide text-white">ATANASOVI&apos;S CARS // AUTO LOG</h2>
        <p className="text-slate-300 text-base mt-2 text-center">
          {seeding
            ? 'Импортиране на историята на Mazda 5 и Honda Jazz от Google Sheets...'
            : 'Свързване с облачната база данни...'}
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0D1117] text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#161E2E] border-2 border-slate-700/90 rounded-3xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/25">
            <Car className="w-9 h-9 text-slate-950 stroke-[2.5]" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-white tracking-tight">ATANASOVI&apos;S CARS</h1>
            <p className="text-sm text-slate-300">
              Лична сервизна книжка и статистика за разходите на твоите автомобили. Влез с Google акаунта си за синхронизация между телефон и лаптоп.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-amber-500/25 transition-all"
          >
            <LogIn className="w-5 h-5" />
            <span>Вход с Google акаунт</span>
          </button>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // 7. RENDER MAIN APPLICATION
  // ==========================================================================
  return (
    <div className="min-h-screen bg-[#0D1117] text-slate-100 text-base font-sans pb-24 sm:pb-14 selection:bg-amber-500 selection:text-slate-950">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl border-2 text-sm sm:text-base font-semibold transition-all ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-400/60 text-rose-100'
              : 'bg-[#161E2E]/95 border-amber-400/60 text-amber-100'
          }`}
        >
          <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* ======================================================================
          TOP HEADER BAR
      ====================================================================== */}
      <header className="sticky top-0 z-30 bg-[#0D1117]/95 backdrop-blur-md border-b border-slate-700/80 shadow-lg shadow-black/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-3">
          {/* Logo & Brand (Clicks back to Home Garage Selector) */}
          <div className="flex items-center gap-3">
            {selectedVehicle && (
              <button
                onClick={() => setSelectedVehicleId(null)}
                title="Назад към всички автомобили"
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#161E2E] hover:bg-[#1F293D] border border-slate-600/80 text-slate-200 text-xs sm:text-sm font-bold transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Гараж</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedVehicleId(null)}
              className="flex items-center gap-3.5 text-left group"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/25 group-hover:scale-105 transition-transform">
                <Car className="w-6 h-6 text-slate-950 stroke-[2.5]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
                  {selectedVehicle ? `${selectedVehicle.make} ${selectedVehicle.model}` : 'МОЯТ ГАРАЖ'}
                </h1>
                <span className="text-xs font-mono font-semibold text-amber-400 tracking-wider uppercase">
                  {selectedVehicle ? selectedVehicle.plate || 'AUTO LOG' : 'AUTO LOG • ИЗБЕРИ МПС'}
                </span>
              </div>
            </button>
          </div>

          {/* Right Controls: Backup + Primary CTA */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Export JSON Button */}
            <button
              onClick={handleExportBackup}
              title="Изтегли резервно копие (JSON)"
              className="hidden sm:flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#161E2E] hover:bg-[#1F293D] border border-slate-600/80 text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4 text-slate-300" />
              <span>Бекъп</span>
            </button>

            {/* Primary Add Record Button (only shown when inside a vehicle) */}
            {selectedVehicle && (
              <button
                onClick={() => {
                  const defaultType =
                    activeTab === 'services'
                      ? 'service'
                      : activeTab === 'documents'
                      ? 'document'
                      : 'repair';
                  openDedicatedModal(defaultType, null, false);
                }}
                className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[2.75]" />
                <span>Нов запис</span>
              </button>
            )}

            {/* Sign Out Button (when logged in with Google) */}
            {user && !user.isAnonymous && (
              <button
                onClick={handleSignOut}
                title={`Изход (${user.email || 'Google'})`}
                className="p-2.5 rounded-xl bg-[#161E2E] hover:bg-rose-950/60 border border-slate-600/80 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 space-y-8">
        {/* ====================================================================
            VIEW A: HOME GARAGE SCREEN (BIG VEHICLE BUTTONS + BIG PLUS BUTTON)
        ==================================================================== */}
        {!selectedVehicle && (
          <section className="space-y-8 py-2 sm:py-6">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Избери автомобил от гаража
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                Докосни автомобил, за да отвориш сервизната книжка, статистиките и документите, или добави ново МПС.
              </p>
            </div>

            {/* Huge Interactive Cards Grid: Active Vehicles + Big Plus Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeVehicles.map((veh) => {
                const vehRepairsTotal = repairs
                  .filter((r) => r.vehicleId === veh.id)
                  .reduce((acc, r) => acc + (Number(r.partsPriceEur) || 0) + (Number(r.laborPriceEur) || 0), 0);
                const vehServicesTotal = services
                  .filter((s) => s.vehicleId === veh.id)
                  .reduce((acc, s) => acc + (Number(s.priceEur) || 0), 0);
                const vehDocsTotal = documents
                  .filter((d) => d.vehicleId === veh.id)
                  .reduce((acc, d) => acc + (Number(d.priceEur) || 0), 0);
                const totalSpent = formatPrice(vehRepairsTotal + vehServicesTotal + vehDocsTotal);

                return (
                  <div
                    key={veh.id}
                    onClick={() => {
                      setSelectedVehicleId(veh.id);
                      setActiveTab('dashboard');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setSelectedVehicleId(veh.id);
                        setActiveTab('dashboard');
                      }
                    }}
                    className="group cursor-pointer text-left bg-[#161E2E] hover:bg-[#1C263B] border-2 border-slate-700/90 hover:border-amber-400 rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[340px] shadow-xl shadow-black/30 transition-all duration-200 active:scale-[0.99]"
                  >
                    {/* Top Row: Make/Model + Plate */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span
                          className="inline-block w-3 h-3 rounded-full mb-2"
                          style={{ backgroundColor: veh.color || '#F59E0B' }}
                        />
                        <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-amber-300 transition-colors">
                          {veh.make} {veh.model}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-300 mt-1">{veh.engine}</p>
                      </div>
                      {veh.plate && (
                        <span className="px-3 py-1.5 rounded-xl bg-[#0D1117] border border-slate-600 text-xs sm:text-sm font-mono font-bold text-slate-100 shrink-0">
                          {veh.plate}
                        </span>
                      )}
                    </div>

                    {/* Center: Real Photo (if uploaded) or Car Silhouette Illustration */}
                    <div className="relative my-5 rounded-2xl bg-[#0D1117]/80 border border-slate-800 overflow-hidden h-44 flex items-center justify-center group/photo">
                      {veh.photoUrl ? (
                        <img
                          src={veh.photoUrl}
                          alt={`${veh.make} ${veh.model}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="p-4">
                          <VehicleArtwork
                            make={veh.make}
                            model={veh.model}
                            accentColor={veh.color || '#F59E0B'}
                          />
                        </div>
                      )}

                      {/* Quick Camera Upload Trigger */}
                      <label
                        onClick={(e) => e.stopPropagation()}
                        title="Качи реална снимка на автомобила"
                        className="cursor-pointer absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-[#0D1117]/90 hover:bg-amber-500 text-slate-200 hover:text-slate-950 border border-slate-600 hover:border-amber-400 text-xs font-bold flex items-center gap-1.5 shadow-lg transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{veh.photoUrl ? 'Смени' : 'Снимка'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadVehiclePhoto(veh.id, file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {/* Bottom Metrics */}
                    <div className="space-y-3 pt-3 border-t border-slate-700/80">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 text-slate-200 font-mono font-semibold">
                          <Gauge className="w-4 h-4 text-amber-400" />
                          {formatKm(veh.currentOdometer)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-700/60">
                        <div className="bg-[#0D1117]/80 border border-slate-700/80 rounded-xl px-3 py-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                            Покупка
                          </span>
                          <span className="font-mono text-base font-extrabold text-cyan-400">
                            {formatPrice(veh.purchasePriceEur)}
                          </span>
                        </div>
                        <div className="bg-[#0D1117]/80 border border-slate-700/80 rounded-xl px-3 py-2 text-right">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                            Разходи
                          </span>
                          <span className="font-mono text-base font-extrabold text-amber-400">
                            {totalSpent}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Big Plus Card for Adding a New Vehicle */}
              <button
                type="button"
                onClick={() => setIsVehicleModalOpen(true)}
                className="group bg-[#161E2E]/60 hover:bg-[#1C263B] border-2 border-dashed border-slate-600 hover:border-amber-400 rounded-3xl p-6 sm:p-7 flex flex-col items-center justify-center min-h-[340px] text-center transition-all duration-200 active:scale-[0.99]"
              >
                <div className="w-20 h-20 rounded-3xl bg-amber-500/15 group-hover:bg-amber-500 border-2 border-amber-400/50 group-hover:border-amber-400 flex items-center justify-center mb-4 transition-all shadow-lg shadow-amber-500/10">
                  <Plus className="w-11 h-11 text-amber-400 group-hover:text-slate-950 stroke-[2.5] transition-colors" />
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white group-hover:text-amber-300 transition-colors">
                  Добави ново МПС
                </h3>
                <p className="text-sm text-slate-400 mt-2 max-w-[240px]">
                  Регистрирай нов автомобил в гаража с VIN, пробег и разходи
                </p>
              </button>
            </div>

            {/* Sold / Archived Vehicles Section (Collapsible) */}
            {soldVehicles.length > 0 && (
              <div className="pt-6 border-t border-slate-800 space-y-4">
                <button
                  type="button"
                  onClick={() => setShowSoldVehicles((prev) => !prev)}
                  className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-slate-200"
                >
                  <Archive className="w-4 h-4 text-slate-400" />
                  <span>
                    Архив / Продадени МПС ({soldVehicles.length}){' '}
                    {showSoldVehicles ? '▲' : '▼'}
                  </span>
                </button>

                {showSoldVehicles && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {soldVehicles.map((veh) => (
                      <button
                        key={veh.id}
                        type="button"
                        onClick={() => {
                          setSelectedVehicleId(veh.id);
                          setActiveTab('dashboard');
                        }}
                        className="text-left bg-[#161E2E]/60 hover:bg-[#161E2E] border border-slate-700/80 rounded-2xl p-4 flex items-center justify-between gap-3 opacity-80 hover:opacity-100 transition-all"
                      >
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold uppercase mb-1">
                            Продаден
                          </span>
                          <h4 className="text-base font-bold text-slate-200">
                            {veh.make} {veh.model}
                          </h4>
                          <p className="text-xs font-mono text-slate-400">{veh.plate || veh.vin}</p>
                        </div>
                        <ArrowUpRight className="w-5 h-5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ====================================================================
            VIEW B: SELECTED VEHICLE DETAILS & SERVICE HISTORY
        ==================================================================== */}
        {selectedVehicle && (
          <>
            {/* Sold Vehicle Banner if viewing archived car */}
            {selectedVehicle.status === 'sold' && (
              <div className="bg-rose-950/50 border border-rose-500/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-rose-200 text-sm font-semibold">
                  <Archive className="w-5 h-5 text-rose-400 shrink-0" />
                  <span>
                    Този автомобил е маркиран като <strong>продаден / неактивен</strong>
                    {selectedVehicle.soldDate ? ` на ${selectedVehicle.soldDate}` : ''}. Данните са запазени в архива.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleVehicleSold(selectedVehicle)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Върни в активния гараж
                </button>
              </div>
            )}

            {/* ================================================================
                VEHICLE PROFILE BANNER
            ================================================================ */}
            <section className="bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-lg shadow-black/25">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative w-full sm:w-44 h-28 rounded-xl bg-[#0D1117] border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                  {selectedVehicle.photoUrl ? (
                    <img
                      src={selectedVehicle.photoUrl}
                      alt={`${selectedVehicle.make} ${selectedVehicle.model}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-2">
                      <VehicleArtwork
                        make={selectedVehicle.make}
                        model={selectedVehicle.model}
                        accentColor={selectedVehicle.color || '#F59E0B'}
                      />
                    </div>
                  )}
                  <label
                    title="Смени снимката на автомобила"
                    className="cursor-pointer absolute bottom-1.5 right-1.5 px-2.5 py-1 rounded-lg bg-[#0D1117]/90 hover:bg-amber-500 text-slate-200 hover:text-slate-950 border border-slate-600 text-[11px] font-bold flex items-center gap-1 shadow transition-colors"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{selectedVehicle.photoUrl ? 'Смени' : 'Качи'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadVehiclePhoto(selectedVehicle.id, file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                      {selectedVehicle.make} {selectedVehicle.model}
                    </h2>
                    {selectedVehicle.plate && (
                      <span className="px-3 py-1 rounded-lg bg-[#0D1117] border border-slate-600 text-sm font-mono font-bold text-slate-100">
                        {selectedVehicle.plate}
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs sm:text-sm font-semibold">
                      {selectedVehicle.engine}
                    </span>
                  </div>

                  {/* VIN Copy Pill & Purchase Date */}
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300">
                    <button
                      onClick={() => handleCopyVin(selectedVehicle.vin)}
                      title="Копирай VIN номера"
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0D1117] hover:bg-slate-800 border border-slate-600 font-mono text-slate-100 transition-colors"
                    >
                      <span className="text-slate-400">VIN:</span>
                      <span className="font-bold tracking-wider">{selectedVehicle.vin}</span>
                      {copiedVin === selectedVehicle.vin ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-amber-400" />
                      )}
                    </button>

                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      Закупена: <strong className="text-slate-100">{selectedVehicle.purchaseDate}</strong>
                    </span>

                    <span className="flex items-center gap-1.5">
                      Покупка:{' '}
                      <strong className="font-mono text-white">
                        {formatPrice(selectedVehicle.purchasePriceEur)}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Quick Odometer & Alerts */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-700/80">
                <div className="bg-[#0D1117] border border-slate-600/90 rounded-xl px-4 py-3">
                  <div className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
                    Текущ пробег
                  </div>
                  <div className="text-lg sm:text-xl font-mono font-extrabold text-amber-400 flex items-center gap-1.5 mt-0.5">
                    <Gauge className="w-5 h-5" />
                    {formatKm(selectedVehicle.currentOdometer)}
                  </div>
                </div>

                {/* Alert Badges */}
                <div className="flex flex-col gap-2">
                  {serviceAlerts.map((al) => (
                    <div
                      key={al.vehicle.id}
                      onClick={() => setActiveTab('services')}
                      className={`cursor-pointer px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
                        al.isOverdue
                          ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                          : al.isUrgent
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                          : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                      }`}
                    >
                      <Droplets className="w-4 h-4 shrink-0" />
                      <span>
                        Обслужване:{' '}
                        {al.isOverdue
                          ? `Просрочено с ${Math.abs(al.remainingKm).toLocaleString('bg-BG')} км`
                          : `след ${al.remainingKm.toLocaleString('bg-BG')} км`}
                      </span>
                    </div>
                  ))}

                  <div
                    onClick={() => setActiveTab('documents')}
                    className={`cursor-pointer px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
                      documentAlerts.some((d) => d.isExpired)
                        ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                        : documentAlerts.length > 0
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                        : 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
                    }`}
                  >
                    <FileCheck className="w-4 h-4 shrink-0" />
                    <span>
                      Документи:{' '}
                      {documentAlerts.length > 0
                        ? `${documentAlerts.length} изтичащи скоро`
                        : 'Всички са валидни'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* ================================================================
                NAVIGATION TABS
            ================================================================ */}
            <nav className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-slate-700/80">
              {[
                { id: 'dashboard', label: 'Табло и статистика', icon: Sparkles },
                {
                  id: 'repairs',
                  label: `Сервизна книжка (${filteredRepairsByVehicle.length})`,
                  icon: Wrench
                },
                {
                  id: 'services',
                  label: `Периодично обслужване (${filteredServicesByVehicle.length})`,
                  icon: Droplets
                },
                {
                  id: 'documents',
                  label: `Документи и такси (${filteredDocsByVehicle.length})`,
                  icon: FileCheck
                }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 sm:px-5 py-3 rounded-t-xl text-sm font-bold whitespace-nowrap border-b-2 transition-all ${
                      active
                        ? 'bg-[#161E2E] border-amber-400 text-amber-400'
                        : 'border-transparent text-slate-300 hover:text-white hover:bg-[#161E2E]/60'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* ================================================================
                TAB 1: DASHBOARD & ANALYTICS
            ================================================================ */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Card 1: Total Maintenance + Docs */}
                  <div className="bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 space-y-2.5 shadow-md shadow-black/20">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      <span>Общо разходи след покупка</span>
                      <Wrench className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-mono font-extrabold text-white">
                      {formatPrice(stats.maintenanceGrandTotalEur)}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 pt-2 border-t border-slate-700/70">
                      С покупката:{' '}
                      <span className="font-mono text-slate-100 font-bold">
                        {formatPrice(stats.totalInvestmentEur)}
                      </span>
                    </div>
                  </div>

                  {/* Card 2: Repairs & Parts */}
                  <div
                    onClick={() => setActiveTab('repairs')}
                    className="cursor-pointer bg-[#161E2E] hover:bg-[#1B2538] border border-slate-700/90 hover:border-amber-400/50 rounded-2xl p-5 space-y-2.5 shadow-md shadow-black/20 transition-all"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      <span>Ремонти и части</span>
                      <Package className="w-4 h-4 text-orange-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-mono font-extrabold text-amber-400">
                      {formatPrice(stats.repairsTotalEur)}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 pt-2 border-t border-slate-700/70">
                      Части:{' '}
                      <span className="font-mono text-slate-100 font-semibold">
                        {formatPrice(stats.partsTotalEur)}
                      </span>{' '}
                      • Труд:{' '}
                      <span className="font-mono text-slate-100 font-semibold">
                        {formatPrice(stats.laborTotalEur)}
                      </span>
                    </div>
                  </div>

                  {/* Card 3: Periodic Services (Oil & Filters ONLY) */}
                  <div
                    onClick={() => setActiveTab('services')}
                    className="cursor-pointer bg-[#161E2E] hover:bg-[#1B2538] border border-slate-700/90 hover:border-emerald-400/50 rounded-2xl p-5 space-y-2.5 shadow-md shadow-black/20 transition-all"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      <span>Обслужване (Масла и филтри)</span>
                      <Droplets className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-400">
                      {formatPrice(stats.servicesTotalEur)}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 pt-2 border-t border-slate-700/70">
                      Записани смени:{' '}
                      <span className="font-mono text-slate-100 font-bold">
                        {filteredServicesByVehicle.length} бр.
                      </span>
                    </div>
                  </div>

                  {/* Card 4: Documents, Insurance & Taxes */}
                  <div
                    onClick={() => setActiveTab('documents')}
                    className="cursor-pointer bg-[#161E2E] hover:bg-[#1B2538] border border-slate-700/90 hover:border-cyan-400/50 rounded-2xl p-5 space-y-2.5 shadow-md shadow-black/20 transition-all"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      <span>Документи, ГО, ГТП и данъци</span>
                      <FileCheck className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-mono font-extrabold text-cyan-400">
                      {formatPrice(stats.docsTotalEur)}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 pt-2 border-t border-slate-700/70">
                      Активни документи:{' '}
                      <span className="font-mono text-slate-100 font-bold">
                        {filteredDocsByVehicle.length} бр.
                      </span>
                    </div>
                  </div>
                </div>

                {/* In-Stock Parts Alert Box (if any) */}
                {stats.inStockParts.length > 0 && (
                  <div className="bg-blue-950/40 border border-blue-400/50 rounded-2xl p-5 shadow-md shadow-black/20">
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="flex items-center gap-2.5 text-blue-300 font-bold text-base">
                        <Package className="w-5 h-5" />
                        <span>Закупени части на склад (чакат монтаж)</span>
                      </div>
                      <span className="text-xs font-mono font-semibold bg-blue-500/25 border border-blue-400/40 text-blue-200 px-3 py-1 rounded-full">
                        {stats.inStockParts.length} бр.
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {stats.inStockParts.map((part) => (
                        <div
                          key={part.id}
                          className="bg-[#0D1117] border border-slate-700/90 rounded-xl p-4 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-bold text-base text-white">{part.name}</div>
                            <div className="text-xs sm:text-sm text-slate-300 mt-0.5">
                              Марка: <span className="text-amber-400 font-mono font-semibold">{part.brand}</span> •{' '}
                              {part.position} • {formatPrice(part.partsPriceEur)}
                            </div>
                          </div>
                          <button
                            onClick={() => setInstallModalRepair(part)}
                            className="px-3.5 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 text-xs sm:text-sm font-extrabold shrink-0 transition-colors"
                          >
                            Монтирай сега
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Analytics Charts Grid: By Category & By Year */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Category Breakdown */}
                  <div className="lg:col-span-2 bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-md shadow-black/20">
                    <h3 className="text-base sm:text-lg font-bold text-white flex items-center justify-between border-b border-slate-700/80 pb-3">
                      <span>Разпределение на разходите по системи</span>
                      <span className="text-xs text-slate-400 font-normal">Топ категории</span>
                    </h3>
                    <div className="space-y-4">
                      {stats.sortedCategories.map((cat) => {
                        const pct =
                          stats.maintenanceGrandTotalEur > 0
                            ? Math.round((cat.eur / stats.maintenanceGrandTotalEur) * 100)
                            : 0;
                        return (
                          <div key={cat.name} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs sm:text-sm">
                              <span className="text-slate-100 font-semibold">{cat.name}</span>
                              <span className="font-mono text-slate-200 font-medium">
                                {formatPrice(cat.eur)}{' '}
                                <span className="text-amber-400 font-bold">({pct}%)</span>
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-[#0D1117] border border-slate-700/70 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                                style={{ width: `${Math.max(pct, 3)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                      {stats.sortedCategories.length === 0 && (
                        <p className="text-sm text-slate-400">Няма записани разходи за този избор.</p>
                      )}
                    </div>
                  </div>

                  {/* Yearly Spending */}
                  <div className="bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-md shadow-black/20">
                    <h3 className="text-base sm:text-lg font-bold text-white border-b border-slate-700/80 pb-3">
                      Разходи по години
                    </h3>
                    <div className="space-y-3">
                      {stats.sortedYears.map((yr) => (
                        <div
                          key={yr.year}
                          className="flex items-center justify-between p-3.5 rounded-xl bg-[#0D1117] border border-slate-700/90"
                        >
                          <span className="font-mono font-bold text-base text-slate-100">{yr.year} г.</span>
                          <span className="font-mono font-extrabold text-base text-amber-400">
                            {formatPrice(yr.eur)}
                          </span>
                        </div>
                      ))}
                      {stats.sortedYears.length === 0 && (
                        <p className="text-sm text-slate-400">Няма данни по години.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Odometer Update Card */}
                <QuickOdometerBar
                  vehicle={selectedVehicle}
                  onUpdate={handleQuickOdometerUpdate}
                />
              </div>
            )}

            {/* ================================================================
                TAB 2: SERVICE BOOK (REPAIRS & PARTS)
            ================================================================ */}
            {activeTab === 'repairs' && (
              <div className="space-y-4">
                {/* Filter Bar */}
                <div className="bg-[#161E2E] border border-slate-700/90 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row gap-3 shadow-md shadow-black/20">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Търси част, марка (KYB, ATE, Lemforder), сервиз (Цецо, Ицо)..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D1117] border border-slate-600/90 text-sm sm:text-base text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#0D1117] border border-slate-600/90 text-sm text-slate-100 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">Всички системи</option>
                    {REPAIR_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#0D1117] border border-slate-600/90 text-sm text-slate-100 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">Всички статуси</option>
                    <option value="Монтирана">Монтирана</option>
                    <option value="Закупена – на склад">Закупена – на склад</option>
                  </select>

                  <button
                    onClick={() => openDedicatedModal('repair', null, true)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold shrink-0 transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Добави ремонт</span>
                  </button>
                </div>

                {/* Repairs List */}
                <div className="space-y-3">
                  {searchedRepairs.map((item) => {
                    const totalItemEur =
                      (Number(item.partsPriceEur) || 0) + (Number(item.laborPriceEur) || 0);
                    const isStock = item.status === 'Закупена – на склад';

                    return (
                      <div
                        key={item.id}
                        className="bg-[#161E2E] hover:bg-[#1B2538] border border-slate-700/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md shadow-black/20 transition-colors"
                      >
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-[#0D1117] border border-slate-600/80 text-xs font-medium text-slate-200">
                              {item.category}
                            </span>

                            {isStock ? (
                              <span className="px-2.5 py-1 rounded-lg bg-blue-500/20 border border-blue-400/50 text-blue-200 text-xs font-bold">
                                На склад
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                                Монтирана
                              </span>
                            )}

                            <span className="text-xs sm:text-sm font-mono font-medium text-slate-300 ml-auto lg:ml-1">
                              {item.date} {item.odometer ? `• ${formatKm(item.odometer)}` : ''}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
                            <h4 className="text-base sm:text-lg font-bold text-white">{item.name}</h4>
                            {item.brand && item.brand !== '-' && (
                              <span className="text-xs sm:text-sm font-mono font-bold text-amber-400 bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 rounded-md">
                                {item.brand}
                              </span>
                            )}
                            {item.qty > 1 && (
                              <span className="text-xs sm:text-sm text-slate-300 font-semibold">
                                ({item.qty} бр.)
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-300">
                            {item.position && item.position !== '-' && (
                              <span>
                                Позиция: <strong className="text-slate-100">{item.position}</strong>
                              </span>
                            )}
                            {item.workshop && item.workshop !== '-' && (
                              <span>
                                Място: <strong className="text-slate-100">{item.workshop}</strong>
                              </span>
                            )}
                          </div>

                          {item.notes && (
                            <p className="text-sm text-slate-200 bg-[#0D1117]/90 border-l-2 border-amber-400 pl-3 py-1.5 rounded-r-lg">
                              {item.notes}
                            </p>
                          )}
                        </div>

                        {/* Right Price & Actions */}
                        <div className="flex items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-700/80">
                          <div className="text-left lg:text-right">
                            <div className="text-lg sm:text-xl font-mono font-extrabold text-amber-400">
                              {formatPrice(totalItemEur)}
                            </div>
                            {Number(item.laborPriceEur) > 0 && (
                              <div className="text-xs text-slate-300 font-mono">
                                Части: {formatPrice(item.partsPriceEur)} + Труд:{' '}
                                {formatPrice(item.laborPriceEur)}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {isStock && (
                              <button
                                onClick={() => setInstallModalRepair(item)}
                                className="px-3 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500 text-blue-200 hover:text-slate-950 border border-blue-400/50 text-xs font-bold transition-colors"
                              >
                                Монтирай
                              </button>
                            )}
                            <button
                              onClick={() => openDedicatedModal('repair', item, true)}
                              title="Редактирай"
                              className="p-2.5 rounded-xl bg-[#0D1117] hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-600/90"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord('repairs', item.id, item.name)}
                              title="Изтрий"
                              className="p-2.5 rounded-xl bg-[#0D1117] hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-600/90"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {searchedRepairs.length === 0 && (
                    <div className="text-center py-12 bg-[#161E2E] border border-slate-700/90 rounded-2xl">
                      <Wrench className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                      <p className="text-slate-300 text-base">
                        Няма намерени ремонти по зададените филтри.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================================================================
                TAB 3: PERIODIC SERVICES (OIL & FILTERS ONLY)
            ================================================================ */}
            {activeTab === 'services' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 shadow-md shadow-black/20">
                  <div>
                    <h3 className="font-bold text-lg sm:text-xl text-white flex items-center gap-2">
                      <Droplets className="w-5 h-5 text-emerald-400" />
                      <span>Периодично обслужване (Масла и филтри)</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                      Само двигателни масла, маслен, въздушен, купе, горивен, газови филтри и течности • Общо:{' '}
                      <strong className="font-mono text-emerald-400">
                        {formatPrice(stats.servicesTotalEur)}
                      </strong>
                    </p>
                  </div>
                  <button
                    onClick={() => openDedicatedModal('service', null, true)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-emerald-500/20 transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Ново обслужване</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredServicesByVehicle.map((srv) => {
                    const veh = vehicleMap[srv.vehicleId];

                    return (
                      <div
                        key={srv.id}
                        className="bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-md shadow-black/20"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              {veh && (
                                <span
                                  className="px-2.5 py-0.5 rounded-md text-xs font-extrabold text-slate-950"
                                  style={{ backgroundColor: veh.color || '#F59E0B' }}
                                >
                                  {veh.make} {veh.model}
                                </span>
                              )}
                              <span className="text-sm font-mono font-semibold text-slate-300">
                                {srv.date}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="font-mono font-extrabold text-lg text-emerald-400">
                                {formatPrice(srv.priceEur)}
                              </span>
                            </div>
                          </div>

                          {/* Oil Brand Badge */}
                          <div className="flex items-center gap-2">
                            <Droplets className="w-4 h-4 text-emerald-400" />
                            <span className="font-bold text-white text-base">
                              Масло: {srv.oilBrand || 'Стандартно обслужване'}
                            </span>
                          </div>

                          {/* Checked Filters Pills */}
                          <div className="flex flex-wrap gap-2">
                            {(srv.items || []).map((it) => (
                              <span
                                key={it}
                                className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs sm:text-sm font-medium"
                              >
                                ✓ {it}
                              </span>
                            ))}
                          </div>

                          {/* Odometer & Next Change Box */}
                          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#0D1117] border border-slate-700/90 text-xs sm:text-sm font-mono">
                            <div>
                              <span className="text-slate-400 block font-sans text-xs">Сменено на:</span>
                              <span className="text-white font-bold">{formatKm(srv.odometer)}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block font-sans text-xs">
                                Следваща смяна:
                              </span>
                              <span className="text-amber-400 font-bold">
                                {formatKm(srv.nextOdometer)}
                              </span>
                            </div>
                          </div>

                          {srv.notes && <p className="text-sm text-slate-300 italic">„{srv.notes}“</p>}
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-700/80">
                          <button
                            onClick={() => openDedicatedModal('service', srv, true)}
                            className="px-3.5 py-2 rounded-xl bg-[#0D1117] hover:bg-slate-800 text-xs sm:text-sm text-slate-200 border border-slate-600/90 flex items-center gap-1.5 font-medium"
                          >
                            <Edit3 className="w-4 h-4" /> Редакция
                          </button>
                          <button
                            onClick={() =>
                              handleDeleteRecord('services', srv.id, `Обслужване от ${srv.date}`)
                            }
                            className="p-2.5 rounded-xl bg-[#0D1117] hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-600/90"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ================================================================
                TAB 4: DOCUMENTS, INSURANCE & TAXES
            ================================================================ */}
            {activeTab === 'documents' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#161E2E] border border-slate-700/90 rounded-2xl p-5 shadow-md shadow-black/20">
                  <div>
                    <h3 className="font-bold text-lg sm:text-xl text-white flex items-center gap-2">
                      <FileCheck className="w-5 h-5 text-cyan-400" />
                      <span>Документи, застраховки и годишни такси</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                      Гражданска отговорност, ГТП, Винетка, Данък МПС и Каско • Общо:{' '}
                      <strong className="font-mono text-cyan-400">
                        {formatPrice(stats.docsTotalEur)}
                      </strong>
                    </p>
                  </div>
                  <button
                    onClick={() => openDedicatedModal('document', null, true)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-cyan-500/20 transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Нов документ / такса</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredDocsByVehicle.map((docItem) => {
                    const today = new Date();
                    const expiry = new Date(docItem.validTo);
                    const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
                    const isExpired = diffDays < 0;
                    const isSoon = diffDays >= 0 && diffDays <= 30;

                    return (
                      <div
                        key={docItem.id}
                        className={`bg-[#161E2E] border rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-md shadow-black/20 ${
                          isExpired
                            ? 'border-rose-500/70 bg-rose-950/20'
                            : isSoon
                            ? 'border-amber-400/70 bg-amber-950/20'
                            : 'border-slate-700/90'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                                isExpired
                                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                                  : isSoon
                                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              }`}
                            >
                              {isExpired
                                ? `Изтекъл преди ${Math.abs(diffDays)} дни`
                                : `Валиден (остават ${diffDays} дни)`}
                            </span>
                            <span className="font-mono font-extrabold text-lg text-cyan-400">
                              {formatPrice(docItem.priceEur)}
                            </span>
                          </div>

                          <div>
                            <h4 className="text-lg font-bold text-white">{docItem.type}</h4>
                            <p className="text-sm text-slate-300 mt-0.5">
                              {docItem.provider || '—'}{' '}
                              {docItem.policyNumber && (
                                <span className="font-mono text-xs text-slate-400">
                                  • № {docItem.policyNumber}
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#0D1117] border border-slate-700/90 text-xs sm:text-sm font-mono">
                            <div>
                              <span className="text-slate-400 block font-sans text-xs">Валиден от:</span>
                              <span className="text-slate-200 font-semibold">
                                {docItem.validFrom || '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block font-sans text-xs">Валиден до:</span>
                              <span
                                className={`font-bold ${
                                  isExpired
                                    ? 'text-rose-400'
                                    : isSoon
                                    ? 'text-amber-400'
                                    : 'text-cyan-400'
                                }`}
                              >
                                {docItem.validTo || '—'}
                              </span>
                            </div>
                          </div>

                          {docItem.notes && (
                            <p className="text-sm text-slate-300 italic">„{docItem.notes}“</p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-700/80">
                          <button
                            onClick={() => handleRenewDocument(docItem)}
                            className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Поднови (+1 год.)
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openDedicatedModal('document', docItem, true)}
                              title="Редактирай"
                              className="p-2 rounded-xl bg-[#0D1117] hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-600/90"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteRecord('documents', docItem.id, docItem.type)
                              }
                              title="Изтрий"
                              className="p-2 rounded-xl bg-[#0D1117] hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-600/90"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filteredDocsByVehicle.length === 0 && (
                    <div className="col-span-full text-center py-12 bg-[#161E2E] border border-slate-700/90 rounded-2xl">
                      <FileCheck className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                      <p className="text-slate-300 text-base">
                        Няма въведени документи или такси за този автомобил.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ====================================================================
                BOTTOM FOOTER ACTION: MARK VEHICLE AS SOLD / ARCHIVED
            ==================================================================== */}
            <div className="pt-8 mt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setSelectedVehicleId(null)}
                className="text-xs sm:text-sm font-semibold text-slate-400 hover:text-white flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Обратно към началния екран на гаража
              </button>

              {selectedVehicle.status === 'sold' ? (
                <button
                  type="button"
                  onClick={() => handleToggleVehicleSold(selectedVehicle)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Върни МПС като активно в гаража</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleToggleVehicleSold(selectedVehicle)}
                  className="px-3.5 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/70 border border-rose-500/40 text-rose-300 hover:text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Маркирай МПС като продадено / неактивно</span>
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {/* ====================================================================
          MODAL: ADD / EDIT RECORD (REPAIR, SERVICE, DOCUMENT)
      ==================================================================== */}
      {isAddModalOpen && (
        <RecordFormModal
          isOpen={isAddModalOpen}
          initialTab={addModalTab}
          lockTab={lockModalTab}
          editingItem={editingItem}
          vehicles={vehicles}
          defaultVehicleId={selectedVehicleId || activeVehicles[0]?.id || vehicles[0]?.id}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingItem(null);
            setLockModalTab(false);
          }}
          onSave={handleSaveRecord}
        />
      )}

      {/* ====================================================================
          MODAL: INSTALL IN-STOCK PART
      ==================================================================== */}
      {installModalRepair && (
        <InstallPartModal
          repair={installModalRepair}
          vehicle={vehicleMap[installModalRepair.vehicleId]}
          onClose={() => setInstallModalRepair(null)}
          onConfirm={(details) => handleInstallStockPart(installModalRepair.id, details)}
        />
      )}

      {/* ====================================================================
          MODAL: ADD NEW VEHICLE
      ==================================================================== */}
      {isVehicleModalOpen && (
        <AddVehicleModal
          onClose={() => setIsVehicleModalOpen(false)}
          onSave={handleSaveVehicle}
        />
      )}

      {/* ====================================================================
          CUSTOM CONFIRMATION DIALOG (NO WINDOW.CONFIRM)
      ==================================================================== */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161E2E] border-2 border-slate-600 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div
              className={`flex items-center gap-3 ${
                confirmDialog.confirmVariant === 'emerald' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-white">{confirmDialog.title}</h3>
            </div>
            <p className="text-base text-slate-200">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2.5 rounded-xl bg-[#0D1117] text-slate-200 text-sm font-semibold border border-slate-600"
              >
                Отказ
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className={`px-5 py-2.5 rounded-xl text-white text-sm font-bold ${
                  confirmDialog.confirmVariant === 'emerald'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {confirmDialog.confirmLabel || 'Изтрий'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: VEHICLE SVG ARTWORK (MPV / HATCHBACK SILHOUETTES)
// ============================================================================
function VehicleArtwork({ make = '', model = '', accentColor = '#F59E0B' }) {
  const label = `${make} ${model}`.toLowerCase();
  const isMpv = label.includes('mazda') || label.includes('5') || label.includes('zafira') || label.includes('touran');

  if (isMpv) {
    // 7-seater MPV Silhouette (Mazda 5 style)
    return (
      <svg viewBox="0 0 260 100" className="w-full h-24 max-w-[230px] drop-shadow-md">
        <defs>
          <linearGradient id="mpvBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="130" cy="88" rx="112" ry="6" fill="#000000" opacity="0.55" />
        {/* Car Body */}
        <path
          d="M22 68 L24 54 C26 47 34 43 48 41 L82 22 C93 17 112 16 142 16 L198 17 C212 18 222 24 228 38 L234 54 C237 60 236 68 230 71 L212 72 C212 58 190 58 190 72 L78 72 C78 58 56 58 56 72 L28 72 C23 72 21 70 22 68 Z"
          fill="url(#mpvBody)"
          stroke={accentColor}
          strokeWidth="2"
        />
        {/* Windows */}
        <path
          d="M86 24 L118 23 L118 40 L58 40 Z"
          fill="#0F172A"
          stroke="#64748B"
          strokeWidth="1.2"
        />
        <path
          d="M124 23 L165 23 L165 40 L124 40 Z"
          fill="#0F172A"
          stroke="#64748B"
          strokeWidth="1.2"
        />
        <path
          d="M171 23 L204 24 C211 25 216 30 219 40 L171 40 Z"
          fill="#0F172A"
          stroke="#64748B"
          strokeWidth="1.2"
        />
        {/* Headlight & Taillight */}
        <path d="M24 50 L36 47 L33 54 L23 55 Z" fill={accentColor} />
        <path d="M229 44 L235 53 L227 54 Z" fill="#EF4444" />
        {/* Wheels */}
        <circle cx="67" cy="72" r="14" fill="#090D16" stroke="#94A3B8" strokeWidth="2.5" />
        <circle cx="67" cy="72" r="6" fill={accentColor} />
        <circle cx="201" cy="72" r="14" fill="#090D16" stroke="#94A3B8" strokeWidth="2.5" />
        <circle cx="201" cy="72" r="6" fill={accentColor} />
      </svg>
    );
  }

  // Compact Hatchback Silhouette (Honda Jazz style)
  return (
    <svg viewBox="0 0 260 100" className="w-full h-24 max-w-[230px] drop-shadow-md">
      <defs>
        <linearGradient id="hatchBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="55%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
      </defs>
      {/* Ground shadow */}
      <ellipse cx="130" cy="88" rx="102" ry="6" fill="#000000" opacity="0.55" />
      {/* Car Body */}
      <path
        d="M32 68 L34 55 C36 48 44 44 58 42 L94 21 C106 16 126 16 154 17 L188 20 C200 22 210 31 216 46 L221 58 C223 64 221 70 215 72 L198 72 C198 58 176 58 176 72 L86 72 C86 58 64 58 64 72 L38 72 C33 72 31 70 32 68 Z"
        fill="url(#hatchBody)"
        stroke={accentColor}
        strokeWidth="2"
      />
      {/* Windows */}
      <path
        d="M98 23 L134 22 L134 40 L68 40 Z"
        fill="#0F172A"
        stroke="#64748B"
        strokeWidth="1.2"
      />
      <path
        d="M140 22 L183 25 C192 26 198 32 203 40 L140 40 Z"
        fill="#0F172A"
        stroke="#64748B"
        strokeWidth="1.2"
      />
      {/* Headlight & Taillight */}
      <path d="M34 51 L47 47 L44 55 L33 56 Z" fill={accentColor} />
      <path d="M213 42 L220 53 L212 54 Z" fill="#EF4444" />
      {/* Wheels */}
      <circle cx="75" cy="72" r="14" fill="#090D16" stroke="#94A3B8" strokeWidth="2.5" />
      <circle cx="75" cy="72" r="6" fill={accentColor} />
      <circle cx="187" cy="72" r="14" fill="#090D16" stroke="#94A3B8" strokeWidth="2.5" />
      <circle cx="187" cy="72" r="6" fill={accentColor} />
    </svg>
  );
}

// ============================================================================
// SUB-COMPONENT: QUICK ODOMETER UPDATER BAR
// ============================================================================
function QuickOdometerBar({ vehicle, onUpdate }) {
  const [kmInput, setKmInput] = useState(vehicle.currentOdometer || '');

  useEffect(() => {
    setKmInput(vehicle.currentOdometer || '');
  }, [vehicle]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!kmInput || Number(kmInput) === Number(vehicle.currentOdometer)) return;
    onUpdate(vehicle.id, kmInput);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#161E2E] border border-slate-700/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-md shadow-black/20"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
          <Gauge className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <span className="text-sm text-slate-300 block">
            Бързо обновяване на километраж за <strong className="text-white">{vehicle.make} {vehicle.model}</strong>
          </span>
          <span className="text-xs sm:text-sm font-mono text-amber-400 font-semibold">
            Последно записан: {Number(vehicle.currentOdometer || 0).toLocaleString('bg-BG')} км
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <input
          type="number"
          value={kmInput}
          onChange={(e) => setKmInput(e.target.value)}
          placeholder="Нови километри..."
          className="w-44 px-3.5 py-2.5 rounded-xl bg-[#0D1117] border border-slate-600 font-mono text-base text-white focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-400/50 font-bold text-sm transition-all"
        >
          Обнови км
        </button>
      </div>
    </form>
  );
}

// ============================================================================
// SUB-COMPONENT: UNIVERSAL ADD / EDIT MODAL (REPAIR, SERVICE, DOCUMENT)
// ============================================================================
function RecordFormModal({ isOpen, initialTab, lockTab, editingItem, vehicles, defaultVehicleId, onClose, onSave }) {
  const [tab, setTab] = useState(initialTab);

  // Shared Fields
  const [vehicleId, setVehicleId] = useState(editingItem?.vehicleId || defaultVehicleId || '');
  const [date, setDate] = useState(
    editingItem?.date || editingItem?.validFrom || new Date().toISOString().slice(0, 10)
  );
  const [odometer, setOdometer] = useState(editingItem?.odometer || '');
  const [notes, setNotes] = useState(editingItem?.notes || '');

  // Repair Fields
  const [category, setCategory] = useState(editingItem?.category || REPAIR_CATEGORIES[0]);
  const [name, setName] = useState(editingItem?.name || '');
  const [brand, setBrand] = useState(editingItem?.brand || '');
  const [qty, setQty] = useState(editingItem?.qty || 1);
  const [position, setPosition] = useState(editingItem?.position || '-');
  const [status, setStatus] = useState(editingItem?.status || 'Монтирана');
  const [partsPriceInput, setPartsPriceInput] = useState(editingItem?.partsPriceEur || '');
  const [laborPriceInput, setLaborPriceInput] = useState(editingItem?.laborPriceEur || '');
  const [workshop, setWorkshop] = useState(editingItem?.workshop || 'Вкъщи / Аз');

  // Service Fields
  const [selectedServiceItems, setSelectedServiceItems] = useState(
    editingItem?.items || ['Масло', 'Маслен филтър', 'Въздушен филтър']
  );
  const [oilBrand, setOilBrand] = useState(editingItem?.oilBrand || '5W40');
  const [servicePriceInput, setServicePriceInput] = useState(editingItem?.priceEur || '');
  const [nextOdometer, setNextOdometer] = useState(editingItem?.nextOdometer || '');

  // Document Fields
  const [docType, setDocType] = useState(editingItem?.type || DOC_TYPES[0]);
  const [provider, setProvider] = useState(editingItem?.provider || '');
  const [policyNumber, setPolicyNumber] = useState(editingItem?.policyNumber || '');
  const [validTo, setValidTo] = useState(
    editingItem?.validTo ||
      new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().slice(0, 10)
  );
  const [docPriceInput, setDocPriceInput] = useState(editingItem?.priceEur || '');

  // Auto-calculate next odometer (+10 000 km) when typing service odometer
  const handleServiceOdoChange = (val) => {
    setOdometer(val);
    if (val && !editingItem) {
      setNextOdometer(Number(val) + 10000);
    }
  };

  const toggleServiceItem = (item) => {
    setSelectedServiceItems((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!vehicleId) return;

    if (tab === 'repair') {
      onSave(
        'repair',
        {
          vehicleId,
          category,
          name: name.trim(),
          brand: brand.trim() || '-',
          qty: Number(qty) || 1,
          position,
          status,
          partsPriceEur: Number(partsPriceInput) || 0,
          laborPriceEur: Number(laborPriceInput) || 0,
          date,
          odometer: Number(odometer) || 0,
          workshop: workshop.trim() || '-',
          notes: notes.trim()
        },
        editingItem?.id
      );
    } else if (tab === 'service') {
      onSave(
        'service',
        {
          vehicleId,
          items: selectedServiceItems,
          oilBrand: oilBrand.trim(),
          priceEur: Number(servicePriceInput) || 0,
          date,
          odometer: Number(odometer) || 0,
          nextOdometer: Number(nextOdometer) || 0,
          notes: notes.trim()
        },
        editingItem?.id
      );
    } else if (tab === 'document') {
      onSave(
        'document',
        {
          vehicleId,
          type: docType,
          provider: provider.trim(),
          policyNumber: policyNumber.trim(),
          validFrom: date,
          validTo,
          priceEur: Number(docPriceInput) || 0,
          notes: notes.trim()
        },
        editingItem?.id
      );
    }
  };

  if (!isOpen) return null;

  const modalTitle = editingItem?.id
    ? tab === 'repair'
      ? 'Редактиране на ремонт / част'
      : tab === 'service'
      ? 'Редактиране на обслужване'
      : 'Редактиране на документ / такса'
    : tab === 'repair'
    ? 'Нов ремонт / част'
    : tab === 'service'
    ? 'Ново периодично обслужване'
    : 'Нов документ / годишна такса';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-[#141923] border border-[#1E2532] rounded-t-3xl sm:rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">{modalTitle}</h3>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-[#1E2532] text-xs font-bold text-amber-400">
              Валута: EUR (€)
            </span>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-[#0B0E14] text-slate-400 hover:text-white border border-[#1E2532]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Record Type Switcher (hidden when opened from a dedicated section or editing) */}
        {!editingItem && !lockTab && (
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0B0E14] border border-[#1E2532]">
            {[
              { id: 'repair', label: 'Ремонт / Част' },
              { id: 'service', label: 'Масло / Филтри' },
              { id: 'document', label: 'ГО / ГТП / Винетка' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors ${
                  tab === t.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Vehicle Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Автомобил</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} ({v.plate || v.vin})
                </option>
              ))}
            </select>
          </div>

          {/* ================================================================
              FORM BODY: REPAIR / PART
          ================================================================ */}
          {tab === 'repair' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Система / Категория
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    {REPAIR_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Статус</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Монтирана">Монтирана</option>
                    <option value="Закупена – на склад">Закупена – на склад</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Наименование на част / ремонт *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Предни амортисьори, Биалетка, Носач..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Марка на частта
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="KYB, Lemforder, ATE..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Брой</label>
                  <input
                    type="number"
                    min="1"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Позиция</label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    {POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Цена части (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={partsPriceInput}
                    onChange={(e) => setPartsPriceInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Цена труд (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={laborPriceInput}
                    onChange={(e) => setLaborPriceInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Дата</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Километраж</label>
                  <input
                    type="number"
                    value={odometer}
                    onChange={(e) => setOdometer(e.target.value)}
                    placeholder="345000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Място / Сервиз
                  </label>
                  <input
                    type="text"
                    list="workshops-list"
                    value={workshop}
                    onChange={(e) => setWorkshop(e.target.value)}
                    placeholder="Вкъщи / Аз, Цецо..."
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                  <datalist id="workshops-list">
                    <option value="Вкъщи / Аз" />
                    <option value='Сервиз "Monster" - Цецо' />
                    <option value="При Ицо" />
                    <option value="Ауто1 Пазарджик" />
                  </datalist>
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              FORM BODY: PERIODIC SERVICE (OIL & FILTERS)
          ================================================================ */}
          {tab === 'service' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">
                  Сменени консумативи (маркирай с клик)
                </label>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_ITEMS_OPTIONS.map((item) => {
                    const checked = selectedServiceItems.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleServiceItem(item)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          checked
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-[#0B0E14] border-[#1E2532] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Марка и вискозитет на маслото
                  </label>
                  <input
                    type="text"
                    value={oilBrand}
                    onChange={(e) => setOilBrand(e.target.value)}
                    placeholder="Castrol 5W40 Gold, Eneos 5W40..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Обща цена (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={servicePriceInput}
                    onChange={(e) => setServicePriceInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Дата</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Текущи км *
                  </label>
                  <input
                    type="number"
                    required
                    value={odometer}
                    onChange={(e) => handleServiceOdoChange(e.target.value)}
                    placeholder="340000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Следваща смяна (км) *
                  </label>
                  <input
                    type="number"
                    required
                    value={nextOdometer}
                    onChange={(e) => setNextOdometer(e.target.value)}
                    placeholder="350000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-amber-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              FORM BODY: DOCUMENT / INSURANCE / TAX
          ================================================================ */}
          {tab === 'document' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Вид документ / такса
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-cyan-500"
                  >
                    {DOC_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Застраховател / Институция
                  </label>
                  <input
                    type="text"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="ДЗИ, Булстрад, BGTOLL..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Номер на полица / квитанция
                  </label>
                  <input
                    type="text"
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    placeholder="BG/02/12600..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Валиден от</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Валиден до (Изтича) *
                  </label>
                  <input
                    type="date"
                    required
                    value={validTo}
                    onChange={(e) => setValidTo(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-cyan-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Цена (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={docPriceInput}
                    onChange={(e) => setDocPriceInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </>
          )}

          {/* Notes Field (Shared across all 3 types) */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Бележки</label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Допълнителни детайли, гаранция, впечатления от сервиза..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[#0B0E14] text-slate-300 text-sm font-medium border border-[#1E2532]"
            >
              Отказ
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20"
            >
              {editingItem?.id ? 'Запази промените' : 'Добави записа'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: INSTALL IN-STOCK PART MODAL
// ============================================================================
function InstallPartModal({ repair, vehicle, onClose, onConfirm }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [odometer, setOdometer] = useState(vehicle?.currentOdometer || '');
  const [laborPriceEur, setLaborPriceEur] = useState('');
  const [workshop, setWorkshop] = useState('Вкъщи / Аз');
  const [notes, setNotes] = useState(repair.notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      vehicleId: repair.vehicleId,
      date,
      odometer,
      laborPriceEur,
      workshop,
      notes
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#141923] border border-blue-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-blue-400">
            <Package className="w-5 h-5" />
            <h3 className="text-base font-bold text-white">Монтаж на част от склад</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-xs">
          <p className="font-bold text-white text-sm">{repair.name}</p>
          <p className="text-slate-400 mt-0.5">
            Марка: <span className="text-amber-400 font-mono">{repair.brand}</span> • Закупена за:{' '}
            <span className="text-white font-mono">€{Number(repair.partsPriceEur || 0).toFixed(2)}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Дата на монтаж *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Километраж *
              </label>
              <input
                type="number"
                required
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Цена за труд (€)
              </label>
              <input
                type="number"
                step="0.01"
                value={laborPriceEur}
                onChange={(e) => setLaborPriceEur(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Къде е монтирана
              </label>
              <input
                type="text"
                value={workshop}
                onChange={(e) => setWorkshop(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Бележки</label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#0B0E14] text-slate-300 text-xs font-medium border border-[#1E2532]"
            >
              Отказ
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs"
            >
              Потвърди монтажа
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ADD NEW VEHICLE MODAL
// ============================================================================
function AddVehicleModal({ onClose, onSave }) {
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [vin, setVin] = useState('');
  const [plate, setPlate] = useState('');
  const [engine, setEngine] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [purchasePriceEur, setPurchasePriceEur] = useState('');
  const [currentOdometer, setCurrentOdometer] = useState('');
  const [color, setColor] = useState('#F59E0B');
  const [photoUrl, setPhotoUrl] = useState('');

  const handlePhotoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 850, 0.8);
      setPhotoUrl(compressed);
    } catch (err) {
      console.error('Image pick error:', err);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!make.trim() || !model.trim()) return;
    onSave({
      make: make.trim().toUpperCase(),
      model: model.trim(),
      vin: vin.trim().toUpperCase(),
      plate: plate.trim().toUpperCase(),
      engine: engine.trim(),
      purchaseDate,
      purchasePriceEur: Number(purchasePriceEur) || 0,
      currentOdometer: Number(currentOdometer) || 0,
      color,
      photoUrl: photoUrl || null
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#141923] border border-[#1E2532] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Добавяне на нов автомобил</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Make & Model */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Марка *</label>
              <input
                type="text"
                required
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="MAZDA, HONDA, VW..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Модел *</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="5, Jazz II, Golf..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white"
              />
            </div>
          </div>

          {/* Optional Vehicle Photo Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Реална снимка на автомобила (по избор)
            </label>
            <label className="cursor-pointer flex items-center justify-center gap-2.5 w-full h-32 rounded-xl bg-[#0B0E14] border border-dashed border-slate-600 hover:border-amber-400 overflow-hidden transition-colors">
              {photoUrl ? (
                <img src={photoUrl} alt="Преглед" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Camera className="w-6 h-6 text-amber-400 mb-1" />
                  <span className="text-xs font-semibold text-slate-300">
                    Избери снимка от галерията или снимай
                  </span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handlePhotoPick} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">VIN номер</label>
              <input
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value)}
                placeholder="JMZ..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Рег. номер</label>
              <input
                type="text"
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                placeholder="PA 1234 AB"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Двигател</label>
              <input
                type="text"
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                placeholder="2.0 Petrol (146 bhp)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Текущ километраж *
              </label>
              <input
                type="number"
                required
                value={currentOdometer}
                onChange={(e) => setCurrentOdometer(e.target.value)}
                placeholder="185000"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Дата покупка</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Покупна цена (€)</label>
              <input
                type="number"
                step="0.01"
                value={purchasePriceEur}
                onChange={(e) => setPurchasePriceEur(e.target.value)}
                placeholder="3500"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-[#1E2532] font-mono text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Цвят маркер</label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full h-9 rounded-xl bg-[#0B0E14] border border-[#1E2532] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#0B0E14] text-slate-300 text-xs font-medium border border-[#1E2532]"
            >
              Отказ
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Добави в гаража
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
