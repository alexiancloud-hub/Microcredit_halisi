import { ImageSourcePropType } from 'react-native';

export type Category = 'Finance' | 'Gestion';

/**
 * Source d'une vidéo, deux possibilités :
 *  - fichier LOCAL (dans mobile/assets/videos) :  require('../../assets/videos/ma-video.mp4')
 *  - lien EN LIGNE (fichier .mp4 direct)       :  'https://mon-site.com/videos/ma-video.mp4'
 * On peut mélanger les deux d'une session à l'autre.
 */
export type VideoSource = string | number;

export type Session = {
  id: string;
  title: string;
  minutes: number;
  categories: Category[];
  /** Miniature affichée dans la liste (image du dossier assets/images). */
  thumb: ImageSourcePropType;
  /** La vidéo (locale ou en ligne, voir VideoSource). */
  url: VideoSource;
  description: string;
  points: string[];
};

export const SESSIONS: Session[] = [
  {
    id: 's1',
    title: 'Gestion financière de votre exploitation',
    minutes: 15,
    categories: ['Finance', 'Gestion'],
    thumb: require('../../assets/images/thumb1.jpg'),
    // Vidéo locale : remplacez le fichier assets/videos/gestion-financiere.mp4 par la vôtre (même nom).
    url: require('../../assets/videos/gestion-financiere.mp4'),
    description: 'Apprenez à suivre vos entrées et sorties d’argent pour prendre de meilleures décisions.',
    points: ['Noter chaque vente et chaque dépense', 'Séparer l’argent de la ferme de celui de la famille', 'Construire une petite réserve'],
  },
  {
    id: 's2',
    title: 'Réussir sa demande de crédit',
    minutes: 10,
    categories: ['Finance'],
    thumb: require('../../assets/images/thumb3.jpg'),
    // Exemple de vidéo EN LIGNE (décommentez et remplacez le lien, puis supprimez la ligne locale) :
    // url: 'https://mon-site.com/videos/reussir-credit.mp4',
    url: require('../../assets/videos/reussir-credit.mp4'),
    description: 'Comprendre l’évaluation du risque et présenter une demande solide.',
    points: ['Choisir un montant adapté à votre budget', 'Comprendre la mensualité', 'Rembourser à temps pour obtenir plus'],
  },
];
