export interface ProjectFormData {
  title: string;
  shortDesc: string;
  description: string;
  coverUrl: string;
  screenshots: string[];
  videoUrl?: string;
  categories: string[];
  genres: string[];
  downloadUrl?: string;
  websiteUrl?: string;
  status: 'draft' | 'published';
}

export interface Project extends ProjectFormData {
  id: string;
  author: string;
  authorAvatar: string;
  likes: number;
  views: number;
  createdAt: string;
  isLiked?: boolean;
}

export const mockProjects: Project[] = [
  {
    id: '1',
    title: 'Cyber Quest 2077',
    shortDesc: 'Футуристический RPG-экшен в открытом мире',
    description: 'Cyber Quest 2077 — это масштабная ролевая игра в открытом мире, действие которой разворачивается в мегаполисе будущего. Исследуйте огромный город, выполняйте задания, улучшайте своего персонажа кибернетическими имплантами и принимайте решения, которые влияют на сюжет. Игра предлагает нелинейное повествование, множество концовок и глубокую систему прокачки.',
    coverUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&h=450&fit=crop',
    ],
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    author: 'GameDev_Studio',
    authorAvatar: 'https://ui-avatars.com/api/?name=Game+Dev&background=0d6efd&color=fff',
    likes: 1247,
    views: 15420,
    categories: ['RPG', 'Action'],
    genres: ['Sci-Fi', 'Open World'],
    downloadUrl: 'https://store.steampowered.com/app/123',
    websiteUrl: 'https://cyberquest2077.com',
    status: 'published',
    createdAt: '2024-01-15',
    isLiked: false,
  },
  {
    id: '2',
    title: 'Mystic Forest',
    shortDesc: 'Атмосферное приключение в волшебном лесу',
    description: 'Mystic Forest — это атмосферное приключение, в котором вы исследуете таинственный волшебный лес. Разгадывайте загадки, общайтесь с духами природы и раскрывайте тайны древнего леса. Игра отличается уникальным визуальным стилем, вдохновлённым работами художников-импрессионистов, и оригинальным саундтреком.',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=800&h=450&fit=crop',
    ],
    author: 'IndieCreator',
    authorAvatar: 'https://ui-avatars.com/api/?name=Indie+Creator&background=28a745&color=fff',
    likes: 892,
    views: 8930,
    categories: ['Adventure', 'Indie'],
    genres: ['Fantasy', 'Story-Rich'],
    websiteUrl: 'https://mysticforest.game',
    status: 'published',
    createdAt: '2024-01-10',
    isLiked: true,
  },
  {
    id: '3',
    title: 'Space Warriors',
    shortDesc: 'Космический шутер с мультиплеером',
    description: 'Space Warriors — динамичный космический шутер с поддержкой многопользовательского режима. Сражайтесь в эпических космических битвах, управляйте различными кораблями и участвуйте в командных сражениях. Игра предлагает несколько режимов: Deathmatch, Capture the Flag и кооперативное прохождение кампании.',
    coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1614728853913-1e22ba0e982b?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=800&h=450&fit=crop',
    ],
    author: 'SpaceDev',
    authorAvatar: 'https://ui-avatars.com/api/?name=Space+Dev&background=dc3545&color=fff',
    likes: 2156,
    views: 23100,
    categories: ['Shooter', 'Multiplayer'],
    genres: ['Sci-Fi', 'Action'],
    downloadUrl: 'https://store.steampowered.com/app/456',
    status: 'published',
    createdAt: '2024-01-20',
    isLiked: false,
  },
  {
    id: '4',
    title: 'Medieval Kingdom',
    shortDesc: 'Стратегия в реальном времени о средневековье',
    description: 'Medieval Kingdom — стратегия в реальном времени, переносящая вас в эпоху Средневековья. Стройте замки, управляйте армиями, развивайте экономику и ведите дипломатические переговоры. Игра предлагает как одиночную кампанию, так и многопользовательские сражения до 8 игроков.',
    coverUrl: 'https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1599739291060-4578e77dac5d?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&h=450&fit=crop',
    ],
    author: 'HistoryGames',
    authorAvatar: 'https://ui-avatars.com/api/?name=History+Games&background=ffc107&color=000',
    likes: 1543,
    views: 18700,
    categories: ['Strategy', 'RTS'],
    genres: ['Historical', 'Medieval'],
    downloadUrl: 'https://store.steampowered.com/app/789',
    websiteUrl: 'https://medievalkingdom.game',
    status: 'published',
    createdAt: '2024-01-05',
    isLiked: false,
  },
  {
    id: '5',
    title: 'Horror Mansion',
    shortDesc: 'Психологический хоррор в заброшенном особняке',
    description: 'Horror Mansion — психологический хоррор от первого лица. Вы просыпаетесь в заброшенном особняке и должны найти способ выбраться, раскрывая мрачные тайны его бывших обитателей. Игра делает упор на атмосферу и повествование, используя динамическое освещение и процедурно генерируемые события.',
    coverUrl: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1509248961158-e54f6934749c?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1505635552518-3448ff116af3?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?w=800&h=450&fit=crop',
    ],
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    author: 'DarkStudio',
    authorAvatar: 'https://ui-avatars.com/api/?name=Dark+Studio&background=6c757d&color=fff',
    likes: 3421,
    views: 41200,
    categories: ['Horror', 'Adventure'],
    genres: ['Psychological', 'Story-Rich'],
    downloadUrl: 'https://store.steampowered.com/app/321',
    status: 'published',
    createdAt: '2024-01-18',
    isLiked: true,
  },
  {
    id: '6',
    title: 'Racing Legends',
    shortDesc: 'Аркадные гонки с реалистичной физикой',
    description: 'Racing Legends — аркадные гонки с упором на зрелищность и доступность. Более 50 лицензированных автомобилей, 20 трасс по всему миру и различные режимы: карьера, быстрый заезд и онлайн-мультиплеер. Физика автомобиля реалистична, но прощает ошибки, что делает игру доступной для новичков.',
    coverUrl: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=800&h=450&fit=crop',
    ],
    author: 'SpeedDev',
    authorAvatar: 'https://ui-avatars.com/api/?name=Speed+Dev&background=fd7e14&color=fff',
    likes: 1876,
    views: 22400,
    categories: ['Racing', 'Sports'],
    genres: ['Arcade', 'Multiplayer'],
    downloadUrl: 'https://store.steampowered.com/app/654',
    status: 'published',
    createdAt: '2024-01-12',
    isLiked: false,
  },
  {
    id: '7',
    title: 'Puzzle World',
    shortDesc: 'Красочная головоломка для всей семьи',
    description: 'Puzzle World — красочная семейная головоломка с более чем 200 уровнями различной сложности. Решайте задачи, комбинируя цвета и формы, открывайте новых персонажей и исследуйте волшебный мир. Игра подходит для игроков всех возрастов и не содержит насилия или рекламы.',
    coverUrl: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1606167668584-78701c57f13d?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1587654780291-39c9404d7dd0?w=800&h=450&fit=crop',
    ],
    author: 'FamilyGames',
    authorAvatar: 'https://ui-avatars.com/api/?name=Family+Games&background=20c997&color=fff',
    likes: 654,
    views: 7800,
    categories: ['Puzzle', 'Casual'],
    genres: ['Family', 'Colorful'],
    websiteUrl: 'https://puzzleworld.game',
    status: 'published',
    createdAt: '2024-01-08',
    isLiked: false,
  },
  {
    id: '8',
    title: 'Battle Arena',
    shortDesc: 'MOBA с уникальными героями и способностями',
    description: 'Battle Arena — многопользовательская онлайн-битва в жанре MOBA. Выбирайте из более чем 40 уникальных героев, каждый со своими способностями и стилем игры. Командные сражения 5 на 5, регулярные обновления и киберспортивные турниры. Игра бесплатна, монетизация только через косметические предметы.',
    coverUrl: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&h=400&fit=crop',
    screenshots: [
      'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&h=450&fit=crop',
      'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=800&h=450&fit=crop',
    ],
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    author: 'ArenaStudio',
    authorAvatar: 'https://ui-avatars.com/api/?name=Arena+Studio&background=6f42c1&color=fff',
    likes: 4532,
    views: 56700,
    categories: ['MOBA', 'Multiplayer'],
    genres: ['Competitive', 'Fantasy'],
    downloadUrl: 'https://store.steampowered.com/app/987',
    websiteUrl: 'https://battlearena.gg',
    status: 'published',
    createdAt: '2024-01-22',
    isLiked: true,
  },
];

export const categories = [
  'RPG', 'Action', 'Adventure', 'Shooter', 'Strategy', 
  'Horror', 'Racing', 'Puzzle', 'MOBA', 'Indie'
];

export const genres = [
  'Sci-Fi', 'Fantasy', 'Historical', 'Story-Rich', 
  'Open World', 'Multiplayer', 'Arcade'
];