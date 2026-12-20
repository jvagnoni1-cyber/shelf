import expansion from "./film-expansion.json";
import expansionTwo from "./film-expansion-2.json";
import expansionThree from "./film-expansion-3.json";
import additionalCovers from "./additional-covers.json";
import { FILM_KEY_ALIASES, rawFilmKey } from "../lib/film-keys";
export type FilmReference = {
  title: string;
  year: number;
  director: string;
  genre: string;
  artworkUrl?: string;
  // Disc formats TMDB's release notes name (films added in expansion 3).
  discs?: string[];
};

const ORIGINAL_FILM_LIBRARY: FilmReference[] = [
  {
    "title": "Seven Samurai",
    "year": 1954,
    "director": "Akira Kurosawa",
    "genre": "Drama",
    "artworkUrl": "/posters/a665111ddddff25b.webp"
  },
  {
    "title": "Rashomon",
    "year": 1950,
    "director": "Akira Kurosawa",
    "genre": "Drama",
    "artworkUrl": "/posters/69c9d2e340b0e6ab.webp"
  },
  {
    "title": "Ikiru",
    "year": 1952,
    "director": "Akira Kurosawa",
    "genre": "Drama",
    "artworkUrl": "/posters/58971b25e2cd80ab.webp"
  },
  {
    "title": "Yojimbo",
    "year": 1961,
    "director": "Akira Kurosawa",
    "genre": "Action",
    "artworkUrl": "/posters/b38871c00b2637a5.webp"
  },
  {
    "title": "High and Low",
    "year": 1963,
    "director": "Akira Kurosawa",
    "genre": "Crime",
    "artworkUrl": "/posters/216fced903150a45.webp"
  },
  {
    "title": "Throne of Blood",
    "year": 1957,
    "director": "Akira Kurosawa",
    "genre": "Drama",
    "artworkUrl": "/posters/3e4023a45e40d6be.webp"
  },
  {
    "title": "Tokyo Story",
    "year": 1953,
    "director": "Yasujiro Ozu",
    "genre": "Drama",
    "artworkUrl": "/posters/4b2cf621bfaa9ef3.webp"
  },
  {
    "title": "Late Spring",
    "year": 1949,
    "director": "Yasujiro Ozu",
    "genre": "Drama",
    "artworkUrl": "/posters/e2393e3b9551b81d.webp"
  },
  {
    "title": "Ugetsu",
    "year": 1953,
    "director": "Kenji Mizoguchi",
    "genre": "Fantasy",
    "artworkUrl": "/posters/d59a8448e34c574b.webp"
  },
  {
    "title": "Sansho the Bailiff",
    "year": 1954,
    "director": "Kenji Mizoguchi",
    "genre": "Drama",
    "artworkUrl": "/posters/d348e82f043c71fe.webp"
  },
  {
    "title": "Life of Oharu",
    "year": 1952,
    "director": "Kenji Mizoguchi",
    "genre": "Drama"
  },
  {
    "title": "Come and See",
    "year": 1985,
    "director": "Elem Klimov",
    "genre": "War",
    "artworkUrl": "/posters/69ff9a5d87e61b4f.webp"
  },
  {
    "title": "Stalker",
    "year": 1979,
    "director": "Andrei Tarkovsky",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/3e5ace71cd36929c.webp"
  },
  {
    "title": "Solaris",
    "year": 1972,
    "director": "Andrei Tarkovsky",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/4722e8919add582c.webp"
  },
  {
    "title": "Andrei Rublev",
    "year": 1966,
    "director": "Andrei Tarkovsky",
    "genre": "Drama",
    "artworkUrl": "/posters/61524d4ce82d8b3c.webp"
  },
  {
    "title": "The Mirror",
    "year": 1975,
    "director": "Andrei Tarkovsky",
    "genre": "Drama"
  },
  {
    "title": "8 1/2",
    "year": 1963,
    "director": "Federico Fellini",
    "genre": "Drama"
  },
  {
    "title": "La Dolce Vita",
    "year": 1960,
    "director": "Federico Fellini",
    "genre": "Drama",
    "artworkUrl": "/posters/40bf5ad3a9e58185.webp"
  },
  {
    "title": "Bicycle Thieves",
    "year": 1948,
    "director": "Vittorio De Sica",
    "genre": "Drama",
    "artworkUrl": "/posters/2e8334121a08a291.webp"
  },
  {
    "title": "Rome, Open City",
    "year": 1945,
    "director": "Roberto Rossellini",
    "genre": "War",
    "artworkUrl": "/posters/57ba65142e3868df.webp"
  },
  {
    "title": "L'Avventura",
    "year": 1960,
    "director": "Michelangelo Antonioni",
    "genre": "Drama",
    "artworkUrl": "/posters/35dbbe87f53c17a9.webp"
  },
  {
    "title": "Persona",
    "year": 1966,
    "director": "Ingmar Bergman",
    "genre": "Drama",
    "artworkUrl": "/posters/9b706b8f98e3a30a.webp"
  },
  {
    "title": "The Seventh Seal",
    "year": 1957,
    "director": "Ingmar Bergman",
    "genre": "Drama",
    "artworkUrl": "/posters/072086d651571703.webp"
  },
  {
    "title": "Wild Strawberries",
    "year": 1957,
    "director": "Ingmar Bergman",
    "genre": "Drama",
    "artworkUrl": "/posters/8bbcdc4fbe8231a9.webp"
  },
  {
    "title": "Cries and Whispers",
    "year": 1972,
    "director": "Ingmar Bergman",
    "genre": "Drama",
    "artworkUrl": "/posters/8c6a57c82308d8ef.webp"
  },
  {
    "title": "Breathless",
    "year": 1960,
    "director": "Jean-Luc Godard",
    "genre": "Crime",
    "artworkUrl": "/posters/cdc415b5094d1063.webp"
  },
  {
    "title": "Pierrot le Fou",
    "year": 1965,
    "director": "Jean-Luc Godard",
    "genre": "Crime",
    "artworkUrl": "/posters/3df0f31e3d9eb78a.webp"
  },
  {
    "title": "Contempt",
    "year": 1963,
    "director": "Jean-Luc Godard",
    "genre": "Drama",
    "artworkUrl": "/posters/4b9d65b12db7b3d2.webp"
  },
  {
    "title": "The 400 Blows",
    "year": 1959,
    "director": "Francois Truffaut",
    "genre": "Drama",
    "artworkUrl": "/posters/6c2c9b41f0995fa2.webp"
  },
  {
    "title": "Jules and Jim",
    "year": 1962,
    "director": "Francois Truffaut",
    "genre": "Romance",
    "artworkUrl": "/posters/820f9d26c54efb27.webp"
  },
  {
    "title": "Au Hasard Balthazar",
    "year": 1966,
    "director": "Robert Bresson",
    "genre": "Drama",
    "artworkUrl": "/posters/05a32118f463301e.webp"
  },
  {
    "title": "A Man Escaped",
    "year": 1956,
    "director": "Robert Bresson",
    "genre": "Drama",
    "artworkUrl": "/posters/c096eafa78f304ed.webp"
  },
  {
    "title": "Playtime",
    "year": 1967,
    "director": "Jacques Tati",
    "genre": "Comedy",
    "artworkUrl": "/posters/5d1afd840f918d5b.webp"
  },
  {
    "title": "Mon Oncle",
    "year": 1958,
    "director": "Jacques Tati",
    "genre": "Comedy",
    "artworkUrl": "/posters/91665bddf0a5be17.webp"
  },
  {
    "title": "The Umbrellas of Cherbourg",
    "year": 1964,
    "director": "Jacques Demy",
    "genre": "Musical",
    "artworkUrl": "/posters/83a19bff63fdea1a.webp"
  },
  {
    "title": "Belle de Jour",
    "year": 1967,
    "director": "Luis Bunuel",
    "genre": "Drama",
    "artworkUrl": "/posters/7b018a6519419729.webp"
  },
  {
    "title": "The Discreet Charm of the Bourgeoisie",
    "year": 1972,
    "director": "Luis Bunuel",
    "genre": "Comedy",
    "artworkUrl": "/posters/e7d8f9959cae692b.webp"
  },
  {
    "title": "Wings of Desire",
    "year": 1987,
    "director": "Wim Wenders",
    "genre": "Fantasy",
    "artworkUrl": "/posters/de6069a6ad7e23c2.webp"
  },
  {
    "title": "Paris, Texas",
    "year": 1984,
    "director": "Wim Wenders",
    "genre": "Drama",
    "artworkUrl": "/posters/ef415d1f5d9e614b.webp"
  },
  {
    "title": "Aguirre, the Wrath of God",
    "year": 1972,
    "director": "Werner Herzog",
    "genre": "Adventure",
    "artworkUrl": "/posters/f9da96d5d65118a0.webp"
  },
  {
    "title": "Fitzcarraldo",
    "year": 1982,
    "director": "Werner Herzog",
    "genre": "Drama",
    "artworkUrl": "/posters/fec37c370b9d2706.webp"
  },
  {
    "title": "Nosferatu the Vampyre",
    "year": 1979,
    "director": "Werner Herzog",
    "genre": "Horror",
    "artworkUrl": "/posters/304f9b1411e5453b.webp"
  },
  {
    "title": "Grizzly Man",
    "year": 2005,
    "director": "Werner Herzog",
    "genre": "Documentary",
    "artworkUrl": "/posters/5f6effc1ba725c4d.webp"
  },
  {
    "title": "The Marriage of Maria Braun",
    "year": 1979,
    "director": "Rainer Werner Fassbinder",
    "genre": "Drama",
    "artworkUrl": "/posters/6cda9741722ef83c.webp"
  },
  {
    "title": "Ali: Fear Eats the Soul",
    "year": 1974,
    "director": "Rainer Werner Fassbinder",
    "genre": "Drama",
    "artworkUrl": "/posters/e825ff9478188819.webp"
  },
  {
    "title": "M",
    "year": 1931,
    "director": "Fritz Lang",
    "genre": "Crime",
    "artworkUrl": "/posters/1e12393abb9c6f66.webp"
  },
  {
    "title": "Metropolis",
    "year": 1927,
    "director": "Fritz Lang",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/be836bfba1287874.webp"
  },
  {
    "title": "The Passion of Joan of Arc",
    "year": 1928,
    "director": "Carl Theodor Dreyer",
    "genre": "Drama",
    "artworkUrl": "/posters/e4832e1d571435c5.webp"
  },
  {
    "title": "Ordet",
    "year": 1955,
    "director": "Carl Theodor Dreyer",
    "genre": "Drama",
    "artworkUrl": "/posters/1331e645d6c44250.webp"
  },
  {
    "title": "In the Mood for Love",
    "year": 2000,
    "director": "Wong Kar-wai",
    "genre": "Romance",
    "artworkUrl": "/posters/1468d1d381bdc491.webp"
  },
  {
    "title": "Chungking Express",
    "year": 1994,
    "director": "Wong Kar-wai",
    "genre": "Romance",
    "artworkUrl": "/posters/b1915e0d92e16f10.webp"
  },
  {
    "title": "Happy Together",
    "year": 1997,
    "director": "Wong Kar-wai",
    "genre": "Romance",
    "artworkUrl": "/posters/869fd0eb0b52dc71.webp"
  },
  {
    "title": "A City of Sadness",
    "year": 1989,
    "director": "Hou Hsiao-hsien",
    "genre": "Drama",
    "artworkUrl": "/posters/19badabf1fdedb7a.webp"
  },
  {
    "title": "Yi Yi",
    "year": 2000,
    "director": "Edward Yang",
    "genre": "Drama",
    "artworkUrl": "/posters/1d016015a6e06943.webp"
  },
  {
    "title": "Oldboy",
    "year": 2003,
    "director": "Park Chan-wook",
    "genre": "Thriller",
    "artworkUrl": "/posters/ebff7985c32f7680.webp"
  },
  {
    "title": "The Handmaiden",
    "year": 2016,
    "director": "Park Chan-wook",
    "genre": "Thriller",
    "artworkUrl": "/posters/48b7b6c85337fb09.webp"
  },
  {
    "title": "Memories of Murder",
    "year": 2003,
    "director": "Bong Joon-ho",
    "genre": "Crime",
    "artworkUrl": "/posters/34cf47f263ac481f.webp"
  },
  {
    "title": "Mother",
    "year": 2009,
    "director": "Bong Joon-ho",
    "genre": "Thriller",
    "artworkUrl": "/posters/13fb1f7eb3ae3b2c.webp"
  },
  {
    "title": "Parasite",
    "year": 2019,
    "director": "Bong Joon-ho",
    "genre": "Thriller"
  },
  {
    "title": "Burning",
    "year": 2018,
    "director": "Lee Chang-dong",
    "genre": "Drama"
  },
  {
    "title": "Poetry",
    "year": 2010,
    "director": "Lee Chang-dong",
    "genre": "Drama",
    "artworkUrl": "/posters/35265eefe9c657c1.webp"
  },
  {
    "title": "Close-Up",
    "year": 1990,
    "director": "Abbas Kiarostami",
    "genre": "Drama",
    "artworkUrl": "/posters/096e724aaae871e4.webp"
  },
  {
    "title": "Taste of Cherry",
    "year": 1997,
    "director": "Abbas Kiarostami",
    "genre": "Drama",
    "artworkUrl": "/posters/58de2f580aa17eed.webp"
  },
  {
    "title": "A Separation",
    "year": 2011,
    "director": "Asghar Farhadi",
    "genre": "Drama",
    "artworkUrl": "/posters/e81b16c89c7f7bdf.webp"
  },
  {
    "title": "The Salesman",
    "year": 2016,
    "director": "Asghar Farhadi",
    "genre": "Drama",
    "artworkUrl": "/posters/f3494dca77e47cc3.webp"
  },
  {
    "title": "City of God",
    "year": 2002,
    "director": "Fernando Meirelles",
    "genre": "Crime",
    "artworkUrl": "/posters/6cb017bbbfc02855.webp"
  },
  {
    "title": "Amores Perros",
    "year": 2000,
    "director": "Alejandro Gonzalez Inarritu",
    "genre": "Drama",
    "artworkUrl": "/posters/e93dcfcd39721950.webp"
  },
  {
    "title": "Y Tu Mama Tambien",
    "year": 2001,
    "director": "Alfonso Cuaron",
    "genre": "Drama",
    "artworkUrl": "/posters/8d77ad45ee750a7c.webp"
  },
  {
    "title": "Roma",
    "year": 2018,
    "director": "Alfonso Cuaron",
    "genre": "Drama"
  },
  {
    "title": "Pan's Labyrinth",
    "year": 2006,
    "director": "Guillermo del Toro",
    "genre": "Fantasy",
    "artworkUrl": "/posters/efd8e6cef270453d.webp"
  },
  {
    "title": "Zama",
    "year": 2017,
    "director": "Lucrecia Martel",
    "genre": "Drama"
  },
  {
    "title": "The Battle of Algiers",
    "year": 1966,
    "director": "Gillo Pontecorvo",
    "genre": "War",
    "artworkUrl": "/posters/9b389a6ae3abe1f1.webp"
  },
  {
    "title": "Cinema Paradiso",
    "year": 1988,
    "director": "Giuseppe Tornatore",
    "genre": "Drama",
    "artworkUrl": "/posters/4e716aa696899a76.webp"
  },
  {
    "title": "Life Is Beautiful",
    "year": 1997,
    "director": "Roberto Benigni",
    "genre": "Drama",
    "artworkUrl": "/posters/e7dc2e69d1115bd8.webp"
  },
  {
    "title": "The Great Beauty",
    "year": 2013,
    "director": "Paolo Sorrentino",
    "genre": "Drama",
    "artworkUrl": "/posters/4d1a0dc3e4e41dca.webp"
  },
  {
    "title": "Amour",
    "year": 2012,
    "director": "Michael Haneke",
    "genre": "Drama",
    "artworkUrl": "/posters/24ac660a787ffdce.webp"
  },
  {
    "title": "The White Ribbon",
    "year": 2009,
    "director": "Michael Haneke",
    "genre": "Drama",
    "artworkUrl": "/posters/b42d6e48480f7e02.webp"
  },
  {
    "title": "Funny Games",
    "year": 1997,
    "director": "Michael Haneke",
    "genre": "Thriller",
    "artworkUrl": "/posters/8dc90caac2acc053.webp"
  },
  {
    "title": "The Piano Teacher",
    "year": 2001,
    "director": "Michael Haneke",
    "genre": "Drama",
    "artworkUrl": "/posters/b5a1bd0482f9eb75.webp"
  },
  {
    "title": "Toni Erdmann",
    "year": 2016,
    "director": "Maren Ade",
    "genre": "Comedy",
    "artworkUrl": "/posters/6148d11d8aec0285.webp"
  },
  {
    "title": "Moonlight",
    "year": 2016,
    "director": "Barry Jenkins",
    "genre": "Drama",
    "artworkUrl": "/posters/bb88db249818dfe7.webp"
  },
  {
    "title": "Lady Bird",
    "year": 2017,
    "director": "Greta Gerwig",
    "genre": "Comedy"
  },
  {
    "title": "The Florida Project",
    "year": 2017,
    "director": "Sean Baker",
    "genre": "Drama"
  },
  {
    "title": "Hereditary",
    "year": 2018,
    "director": "Ari Aster",
    "genre": "Horror"
  },
  {
    "title": "Midsommar",
    "year": 2019,
    "director": "Ari Aster",
    "genre": "Horror"
  },
  {
    "title": "The Witch",
    "year": 2015,
    "director": "Robert Eggers",
    "genre": "Horror",
    "artworkUrl": "/posters/807cf73a03bfc302.webp"
  },
  {
    "title": "The Lighthouse",
    "year": 2019,
    "director": "Robert Eggers",
    "genre": "Drama"
  },
  {
    "title": "Uncut Gems",
    "year": 2019,
    "director": "Josh and Benny Safdie",
    "genre": "Thriller"
  },
  {
    "title": "Good Time",
    "year": 2017,
    "director": "Josh and Benny Safdie",
    "genre": "Thriller"
  },
  {
    "title": "First Reformed",
    "year": 2017,
    "director": "Paul Schrader",
    "genre": "Drama"
  },
  {
    "title": "There Will Be Blood",
    "year": 2007,
    "director": "Paul Thomas Anderson",
    "genre": "Drama",
    "artworkUrl": "/posters/528ebe0ecf59362a.webp"
  },
  {
    "title": "Phantom Thread",
    "year": 2017,
    "director": "Paul Thomas Anderson",
    "genre": "Drama"
  },
  {
    "title": "Punch-Drunk Love",
    "year": 2002,
    "director": "Paul Thomas Anderson",
    "genre": "Romance",
    "artworkUrl": "/posters/a7337b9d1a9184ba.webp"
  },
  {
    "title": "Magnolia",
    "year": 1999,
    "director": "Paul Thomas Anderson",
    "genre": "Drama",
    "artworkUrl": "/posters/4074ba726ca0daa0.webp"
  },
  {
    "title": "The Master",
    "year": 2012,
    "director": "Paul Thomas Anderson",
    "genre": "Drama",
    "artworkUrl": "/posters/8cb40dd101e8cd3c.webp"
  },
  {
    "title": "No Country for Old Men",
    "year": 2007,
    "director": "Joel and Ethan Coen",
    "genre": "Thriller",
    "artworkUrl": "/posters/9ebdc24612c5dc01.webp"
  },
  {
    "title": "Inside Llewyn Davis",
    "year": 2013,
    "director": "Joel and Ethan Coen",
    "genre": "Drama",
    "artworkUrl": "/posters/09765f63476d565f.webp"
  },
  {
    "title": "A Serious Man",
    "year": 2009,
    "director": "Joel and Ethan Coen",
    "genre": "Comedy",
    "artworkUrl": "/posters/0d783bea658ede12.webp"
  },
  {
    "title": "Fargo",
    "year": 1996,
    "director": "Joel and Ethan Coen",
    "genre": "Crime",
    "artworkUrl": "/posters/44d610284d19fdd9.webp"
  },
  {
    "title": "Blood Simple",
    "year": 1984,
    "director": "Joel and Ethan Coen",
    "genre": "Crime",
    "artworkUrl": "/posters/ba43cfdd3443308e.webp"
  },
  {
    "title": "Eternal Sunshine of the Spotless Mind",
    "year": 2004,
    "director": "Michel Gondry",
    "genre": "Romance",
    "artworkUrl": "/posters/329f12f4fb70ee61.webp"
  },
  {
    "title": "Being John Malkovich",
    "year": 1999,
    "director": "Spike Jonze",
    "genre": "Comedy",
    "artworkUrl": "/posters/0312c65f78781391.webp"
  },
  {
    "title": "Her",
    "year": 2013,
    "director": "Spike Jonze",
    "genre": "Romance",
    "artworkUrl": "/posters/dc1ecf36c4d797f3.webp"
  },
  {
    "title": "Under the Skin",
    "year": 2013,
    "director": "Jonathan Glazer",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/870b98b65ed89e69.webp"
  },
  {
    "title": "Ex Machina",
    "year": 2014,
    "director": "Alex Garland",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/2643e6985c51afcd.webp"
  },
  {
    "title": "Annihilation",
    "year": 2018,
    "director": "Alex Garland",
    "genre": "Sci-Fi"
  },
  {
    "title": "Arrival",
    "year": 2016,
    "director": "Denis Villeneuve",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/bc611eebfae2bb47.webp"
  },
  {
    "title": "Blade Runner 2049",
    "year": 2017,
    "director": "Denis Villeneuve",
    "genre": "Sci-Fi"
  },
  {
    "title": "Enemy",
    "year": 2013,
    "director": "Denis Villeneuve",
    "genre": "Thriller",
    "artworkUrl": "/posters/4d3a4152c3064e0a.webp"
  },
  {
    "title": "Moon",
    "year": 2009,
    "director": "Duncan Jones",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/8eab1278e63fc2b5.webp"
  },
  {
    "title": "Drive",
    "year": 2011,
    "director": "Nicolas Winding Refn",
    "genre": "Crime",
    "artworkUrl": "/posters/65fd48000ee5fd7a.webp"
  },
  {
    "title": "The Neon Demon",
    "year": 2016,
    "director": "Nicolas Winding Refn",
    "genre": "Horror",
    "artworkUrl": "/posters/d7f49acf996a443b.webp"
  },
  {
    "title": "Melancholia",
    "year": 2011,
    "director": "Lars von Trier",
    "genre": "Drama",
    "artworkUrl": "/posters/5202d51b98f2aa06.webp"
  },
  {
    "title": "Dogville",
    "year": 2003,
    "director": "Lars von Trier",
    "genre": "Drama",
    "artworkUrl": "/posters/4f12978e5f4257d3.webp"
  },
  {
    "title": "Nymphomaniac",
    "year": 2013,
    "director": "Lars von Trier",
    "genre": "Drama"
  },
  {
    "title": "The Tree of Life",
    "year": 2011,
    "director": "Terrence Malick",
    "genre": "Drama",
    "artworkUrl": "/posters/bf4f12724db9dd53.webp"
  },
  {
    "title": "Days of Heaven",
    "year": 1978,
    "director": "Terrence Malick",
    "genre": "Drama",
    "artworkUrl": "/posters/8d441d8fbb358e30.webp"
  },
  {
    "title": "Badlands",
    "year": 1973,
    "director": "Terrence Malick",
    "genre": "Crime",
    "artworkUrl": "/posters/89dac5b6f5ea96c4.webp"
  },
  {
    "title": "A Ghost Story",
    "year": 2017,
    "director": "David Lowery",
    "genre": "Drama",
    "artworkUrl": "/posters/b4f2e21d718481fb.webp"
  },
  {
    "title": "The Green Knight",
    "year": 2021,
    "director": "David Lowery",
    "genre": "Fantasy"
  },
  {
    "title": "Columbus",
    "year": 2017,
    "director": "Kogonada",
    "genre": "Drama"
  },
  {
    "title": "First Cow",
    "year": 2019,
    "director": "Kelly Reichardt",
    "genre": "Drama"
  },
  {
    "title": "Certain Women",
    "year": 2016,
    "director": "Kelly Reichardt",
    "genre": "Drama",
    "artworkUrl": "/posters/bc9452f221e2c7ec.webp"
  },
  {
    "title": "You Were Never Really Here",
    "year": 2017,
    "director": "Lynne Ramsay",
    "genre": "Thriller"
  },
  {
    "title": "We Need to Talk About Kevin",
    "year": 2011,
    "director": "Lynne Ramsay",
    "genre": "Drama",
    "artworkUrl": "/posters/1827ce6226ca0229.webp"
  },
  {
    "title": "Spirited Away",
    "year": 2001,
    "director": "Hayao Miyazaki",
    "genre": "Animation",
    "artworkUrl": "/posters/49a48ebdc5ad0f70.webp"
  },
  {
    "title": "My Neighbor Totoro",
    "year": 1988,
    "director": "Hayao Miyazaki",
    "genre": "Animation",
    "artworkUrl": "/posters/d0bef79e48b348f3.webp"
  },
  {
    "title": "Princess Mononoke",
    "year": 1997,
    "director": "Hayao Miyazaki",
    "genre": "Animation",
    "artworkUrl": "/posters/a209b5e1f9c5bb56.webp"
  },
  {
    "title": "Nausicaa of the Valley of the Wind",
    "year": 1984,
    "director": "Hayao Miyazaki",
    "genre": "Animation",
    "artworkUrl": "/posters/4180366d69f3e777.webp"
  },
  {
    "title": "Howl's Moving Castle",
    "year": 2004,
    "director": "Hayao Miyazaki",
    "genre": "Animation",
    "artworkUrl": "/posters/93209e1db3be33e3.webp"
  },
  {
    "title": "The Boy and the Heron",
    "year": 2023,
    "director": "Hayao Miyazaki",
    "genre": "Animation"
  },
  {
    "title": "Grave of the Fireflies",
    "year": 1988,
    "director": "Isao Takahata",
    "genre": "Animation",
    "artworkUrl": "/posters/f5875173fafa2ab3.webp"
  },
  {
    "title": "The Tale of the Princess Kaguya",
    "year": 2013,
    "director": "Isao Takahata",
    "genre": "Animation",
    "artworkUrl": "/posters/46f4066a3f2a241b.webp"
  },
  {
    "title": "Perfect Blue",
    "year": 1997,
    "director": "Satoshi Kon",
    "genre": "Animation",
    "artworkUrl": "/posters/b785a55b8937dfa5.webp"
  },
  {
    "title": "Paprika",
    "year": 2006,
    "director": "Satoshi Kon",
    "genre": "Animation",
    "artworkUrl": "/posters/f6e57bf8a24d9dc7.webp"
  },
  {
    "title": "Millennium Actress",
    "year": 2001,
    "director": "Satoshi Kon",
    "genre": "Animation",
    "artworkUrl": "/posters/4be1a555df6473b7.webp"
  },
  {
    "title": "Akira",
    "year": 1988,
    "director": "Katsuhiro Otomo",
    "genre": "Animation",
    "artworkUrl": "/posters/1d67fdcc86d2376a.webp"
  },
  {
    "title": "Ghost in the Shell",
    "year": 1995,
    "director": "Mamoru Oshii",
    "genre": "Animation",
    "artworkUrl": "/posters/ec08fadd5492e07f.webp"
  },
  {
    "title": "Your Name",
    "year": 2016,
    "director": "Makoto Shinkai",
    "genre": "Animation",
    "artworkUrl": "/posters/6076b87de2a7bfd3.webp"
  },
  {
    "title": "A Silent Voice",
    "year": 2016,
    "director": "Naoko Yamada",
    "genre": "Animation",
    "artworkUrl": "/posters/f4b449f438deff26.webp"
  },
  {
    "title": "Wolf Children",
    "year": 2012,
    "director": "Mamoru Hosoda",
    "genre": "Animation",
    "artworkUrl": "/posters/e8177610748ed340.webp"
  },
  {
    "title": "Song of the Sea",
    "year": 2014,
    "director": "Tomm Moore",
    "genre": "Animation",
    "artworkUrl": "/posters/d561399ef234399d.webp"
  },
  {
    "title": "The Secret of Kells",
    "year": 2009,
    "director": "Tomm Moore",
    "genre": "Animation",
    "artworkUrl": "/posters/32f564bfe6def831.webp"
  },
  {
    "title": "Wolfwalkers",
    "year": 2020,
    "director": "Tomm Moore",
    "genre": "Animation"
  },
  {
    "title": "Persepolis",
    "year": 2007,
    "director": "Marjane Satrapi",
    "genre": "Animation",
    "artworkUrl": "/posters/948edf206e9856ff.webp"
  },
  {
    "title": "Isle of Dogs",
    "year": 2018,
    "director": "Wes Anderson",
    "genre": "Animation"
  },
  {
    "title": "Fantastic Mr. Fox",
    "year": 2009,
    "director": "Wes Anderson",
    "genre": "Animation",
    "artworkUrl": "/posters/9ee6a9362f04857d.webp"
  },
  {
    "title": "Waltz with Bashir",
    "year": 2008,
    "director": "Ari Folman",
    "genre": "Animation",
    "artworkUrl": "/posters/5811a8d02625f7a8.webp"
  },
  {
    "title": "Anomalisa",
    "year": 2015,
    "director": "Charlie Kaufman",
    "genre": "Animation",
    "artworkUrl": "/posters/1a7a68f5eeef6afb.webp"
  },
  {
    "title": "The Triplets of Belleville",
    "year": 2003,
    "director": "Sylvain Chomet",
    "genre": "Animation",
    "artworkUrl": "/posters/73b16432ccbf819c.webp"
  },
  {
    "title": "Corpse Bride",
    "year": 2005,
    "director": "Tim Burton",
    "genre": "Animation",
    "artworkUrl": "/posters/5ab09d51f1589c31.webp"
  },
  {
    "title": "Coraline",
    "year": 2009,
    "director": "Henry Selick",
    "genre": "Animation",
    "artworkUrl": "/posters/ad55adabc493bb8a.webp"
  },
  {
    "title": "Fantastic Planet",
    "year": 1973,
    "director": "Rene Laloux",
    "genre": "Animation",
    "artworkUrl": "/posters/00aecedcb1068fa7.webp"
  },
  {
    "title": "Watership Down",
    "year": 1978,
    "director": "Martin Rosen",
    "genre": "Animation",
    "artworkUrl": "/posters/0f509ecc00be4dcb.webp"
  },
  {
    "title": "The Grand Budapest Hotel",
    "year": 2014,
    "director": "Wes Anderson",
    "genre": "Comedy",
    "artworkUrl": "/posters/12f1e08c9745f3db.webp"
  },
  {
    "title": "Moonrise Kingdom",
    "year": 2012,
    "director": "Wes Anderson",
    "genre": "Comedy",
    "artworkUrl": "/posters/daa65cae068e9d6a.webp"
  },
  {
    "title": "Rushmore",
    "year": 1998,
    "director": "Wes Anderson",
    "genre": "Comedy",
    "artworkUrl": "/posters/f5c551d3da0b10e5.webp"
  },
  {
    "title": "The Royal Tenenbaums",
    "year": 2001,
    "director": "Wes Anderson",
    "genre": "Comedy",
    "artworkUrl": "/posters/a05a688e8e460d4a.webp"
  },
  {
    "title": "Suspiria",
    "year": 1977,
    "director": "Dario Argento",
    "genre": "Horror",
    "artworkUrl": "/posters/f04560ba220468c0.webp"
  },
  {
    "title": "The Texas Chain Saw Massacre",
    "year": 1974,
    "director": "Tobe Hooper",
    "genre": "Horror",
    "artworkUrl": "/posters/262bce870b91df7a.webp"
  },
  {
    "title": "Eraserhead",
    "year": 1977,
    "director": "David Lynch",
    "genre": "Horror",
    "artworkUrl": "/posters/224aa581be14a043.webp"
  },
  {
    "title": "Mulholland Drive",
    "year": 2001,
    "director": "David Lynch",
    "genre": "Drama",
    "artworkUrl": "/posters/073061f1318dd90b.webp"
  },
  {
    "title": "Blue Velvet",
    "year": 1986,
    "director": "David Lynch",
    "genre": "Thriller",
    "artworkUrl": "/posters/302b36e97eb2f908.webp"
  },
  {
    "title": "The Shining",
    "year": 1980,
    "director": "Stanley Kubrick",
    "genre": "Horror",
    "artworkUrl": "/posters/770022f260b8da65.webp"
  },
  {
    "title": "Barry Lyndon",
    "year": 1975,
    "director": "Stanley Kubrick",
    "genre": "Drama",
    "artworkUrl": "/posters/eb25ac335028e2a9.webp"
  },
  {
    "title": "2001: A Space Odyssey",
    "year": 1968,
    "director": "Stanley Kubrick",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/c7c7b2cb017aed13.webp"
  },
  {
    "title": "A Clockwork Orange",
    "year": 1971,
    "director": "Stanley Kubrick",
    "genre": "Crime",
    "artworkUrl": "/posters/5be48e0df97da3f0.webp"
  },
  {
    "title": "Paths of Glory",
    "year": 1957,
    "director": "Stanley Kubrick",
    "genre": "War",
    "artworkUrl": "/posters/de2df9a024edd240.webp"
  },
  {
    "title": "The Act of Killing",
    "year": 2012,
    "director": "Joshua Oppenheimer",
    "genre": "Documentary",
    "artworkUrl": "/posters/d430ebd58e7044f2.webp"
  },
  {
    "title": "Honeyland",
    "year": 2019,
    "director": "Tamara Kotevska and Ljubomir Stefanov",
    "genre": "Documentary"
  },
  {
    "title": "Free Solo",
    "year": 2018,
    "director": "Jimmy Chin and Elizabeth Chai Vasarhelyi",
    "genre": "Documentary"
  },
  {
    "title": "Man on Wire",
    "year": 2008,
    "director": "James Marsh",
    "genre": "Documentary",
    "artworkUrl": "/posters/e3dd48a9896d09ce.webp"
  },
  {
    "title": "The Lobster",
    "year": 2015,
    "director": "Yorgos Lanthimos",
    "genre": "Comedy",
    "artworkUrl": "/posters/a3878620c7bb7059.webp"
  },
  {
    "title": "The Favourite",
    "year": 2018,
    "director": "Yorgos Lanthimos",
    "genre": "Comedy"
  },
  {
    "title": "Poor Things",
    "year": 2023,
    "director": "Yorgos Lanthimos",
    "genre": "Comedy"
  },
  {
    "title": "Dogtooth",
    "year": 2009,
    "director": "Yorgos Lanthimos",
    "genre": "Drama",
    "artworkUrl": "/posters/e4de897993aab930.webp"
  },
  {
    "title": "The Killing of a Sacred Deer",
    "year": 2017,
    "director": "Yorgos Lanthimos",
    "genre": "Thriller"
  },
  {
    "title": "La La Land",
    "year": 2016,
    "director": "Damien Chazelle",
    "genre": "Musical",
    "artworkUrl": "/posters/d85329d95e03a678.webp"
  },
  {
    "title": "Memento",
    "year": 2000,
    "director": "Christopher Nolan",
    "genre": "Thriller",
    "artworkUrl": "/posters/7a156355f7321354.webp"
  },
  {
    "title": "Nightcrawler",
    "year": 2014,
    "director": "Dan Gilroy",
    "genre": "Thriller",
    "artworkUrl": "/posters/623e1dbb78ea86f3.webp"
  },
  {
    "title": "Shaun of the Dead",
    "year": 2004,
    "director": "Edgar Wright",
    "genre": "Comedy",
    "artworkUrl": "/posters/2392fb3b269253df.webp"
  },
  {
    "title": "Into the Wild",
    "year": 2007,
    "director": "Sean Penn",
    "genre": "Drama",
    "artworkUrl": "/posters/398a5b1e24275e78.webp"
  },
  {
    "title": "Baby Driver",
    "year": 2017,
    "director": "Edgar Wright",
    "genre": "Action",
    "artworkUrl": "/posters/d8488f12bfa160f6.webp"
  },
  {
    "title": "Boyhood",
    "year": 2014,
    "director": "Richard Linklater",
    "genre": "Drama",
    "artworkUrl": "/posters/77054be7d562335a.webp"
  },
  {
    "title": "Everything Everywhere All at Once",
    "year": 2022,
    "director": "Daniel Kwan and Daniel Scheinert",
    "genre": "Sci-Fi"
  },
  {
    "title": "12 Angry Men",
    "year": 1957,
    "director": "Sidney Lumet",
    "genre": "Drama",
    "artworkUrl": "/posters/01f61e2b161bd06c.webp"
  },
  {
    "title": "Whiplash",
    "year": 2014,
    "director": "Damien Chazelle",
    "genre": "Drama",
    "artworkUrl": "/posters/c5c3de90f1294575.webp"
  },
  {
    "title": "Portrait of a Lady on Fire",
    "year": 2019,
    "director": "Celine Sciamma",
    "genre": "Romance"
  },
  {
    "title": "Aftersun",
    "year": 2022,
    "director": "Charlotte Wells",
    "genre": "Drama"
  },
  {
    "title": "Puss in Boots: The Last Wish",
    "year": 2022,
    "director": "Joel Crawford",
    "genre": "Animation"
  },
  {
    "title": "Sound of Metal",
    "year": 2019,
    "director": "Darius Marder",
    "genre": "Drama"
  },
  {
    "title": "Children of Men",
    "year": 2006,
    "director": "Alfonso Cuaron",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/3e57fe6203c7c8e3.webp"
  },
  {
    "title": "Eighth Grade",
    "year": 2018,
    "director": "Bo Burnham",
    "genre": "Drama"
  },
  {
    "title": "Promising Young Woman",
    "year": 2020,
    "director": "Emerald Fennell",
    "genre": "Thriller"
  },
  {
    "title": "Chef",
    "year": 2014,
    "director": "Jon Favreau",
    "genre": "Comedy",
    "artworkUrl": "/posters/57b630be03aafc4d.webp"
  },
  {
    "title": "District 9",
    "year": 2009,
    "director": "Neill Blomkamp",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/5e1c5a43a33d9fb1.webp"
  },
  {
    "title": "What We Do in the Shadows",
    "year": 2014,
    "director": "Taika Waititi and Jemaine Clement",
    "genre": "Comedy",
    "artworkUrl": "/posters/203ba7ee7a37cd4d.webp"
  },
  {
    "title": "Burn After Reading",
    "year": 2008,
    "director": "Joel and Ethan Coen",
    "genre": "Comedy",
    "artworkUrl": "/posters/a6b74779562ed5f0.webp"
  },
  {
    "title": "Dune",
    "year": 2021,
    "director": "Denis Villeneuve",
    "genre": "Sci-Fi"
  },
  {
    "title": "Dune: Part Two",
    "year": 2024,
    "director": "Denis Villeneuve",
    "genre": "Sci-Fi"
  },
  {
    "title": "Scott Pilgrim vs. the World",
    "year": 2010,
    "director": "Edgar Wright",
    "genre": "Comedy",
    "artworkUrl": "/posters/ed983a5a07075227.webp"
  },
  {
    "title": "Little Miss Sunshine",
    "year": 2006,
    "director": "Jonathan Dayton and Valerie Faris",
    "genre": "Comedy",
    "artworkUrl": "/posters/95cb6bc2e14d10a2.webp"
  },
  {
    "title": "Past Lives",
    "year": 2023,
    "director": "Celine Song",
    "genre": "Romance"
  },
  {
    "title": "Mad Max: Fury Road",
    "year": 2015,
    "director": "George Miller",
    "genre": "Action",
    "artworkUrl": "/posters/daf0de1406858504.webp"
  },
  {
    "title": "The Holdovers",
    "year": 2023,
    "director": "Alexander Payne",
    "genre": "Drama"
  },
  {
    "title": "Sicario",
    "year": 2015,
    "director": "Denis Villeneuve",
    "genre": "Thriller",
    "artworkUrl": "/posters/700a692b01e94611.webp"
  },
  {
    "title": "The Nice Guys",
    "year": 2016,
    "director": "Shane Black",
    "genre": "Comedy",
    "artworkUrl": "/posters/4ae9add67a14100b.webp"
  },
  {
    "title": "The Secret Life of Walter Mitty",
    "year": 2013,
    "director": "Ben Stiller",
    "genre": "Adventure",
    "artworkUrl": "/posters/5c2ee42470e77eaf.webp"
  },
  {
    "title": "Palm Springs",
    "year": 2020,
    "director": "Max Barbakow",
    "genre": "Comedy"
  },
  {
    "title": "The Hunt (Jagten)",
    "year": 2012,
    "director": "Thomas Vinterberg",
    "genre": "Drama"
  },
  {
    "title": "The Intouchables",
    "year": 2011,
    "director": "Olivier Nakache and Eric Toledano",
    "genre": "Comedy",
    "artworkUrl": "/posters/3e712256fa7e9fe3.webp"
  },
  {
    "title": "Rango",
    "year": 2011,
    "director": "Gore Verbinski",
    "genre": "Animation",
    "artworkUrl": "/posters/6edefe505e79bd56.webp"
  },
  {
    "title": "Fury",
    "year": 2014,
    "director": "David Ayer",
    "genre": "War",
    "artworkUrl": "/posters/1a21d6e30220c4bd.webp"
  },
  {
    "title": "In Bruges",
    "year": 2008,
    "director": "Martin McDonagh",
    "genre": "Comedy",
    "artworkUrl": "/posters/bed1ed51f553a30a.webp"
  },
  {
    "title": "Watchmen",
    "year": 2009,
    "director": "Zack Snyder",
    "genre": "Action",
    "artworkUrl": "/posters/58888f061127d665.webp"
  },
  {
    "title": "Kubo and the Two Strings",
    "year": 2016,
    "director": "Travis Knight",
    "genre": "Animation",
    "artworkUrl": "/posters/596f1cfa04eef6be.webp"
  },
  {
    "title": "Office Space",
    "year": 1999,
    "director": "Mike Judge",
    "genre": "Comedy",
    "artworkUrl": "/posters/0cdf21a1c4a62f7b.webp"
  },
  {
    "title": "The Peanut Butter Falcon",
    "year": 2019,
    "director": "Tyler Nilson and Michael Schwartz",
    "genre": "Drama"
  },
  {
    "title": "The Blues Brothers",
    "year": 1980,
    "director": "John Landis",
    "genre": "Comedy",
    "artworkUrl": "/posters/841d04066e9e1d01.webp"
  },
  {
    "title": "The Raid",
    "year": 2011,
    "director": "Gareth Evans",
    "genre": "Action",
    "artworkUrl": "/posters/f0d9ad00792ce708.webp"
  },
  {
    "title": "Upgrade",
    "year": 2018,
    "director": "Leigh Whannell",
    "genre": "Sci-Fi"
  },
  {
    "title": "A Scanner Darkly",
    "year": 2006,
    "director": "Richard Linklater",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/e145a41fd8e2a795.webp"
  },
  {
    "title": "Death at a Funeral",
    "year": 2007,
    "director": "Frank Oz",
    "genre": "Comedy",
    "artworkUrl": "/posters/041e31ed105b791b.webp"
  },
  {
    "title": "The Boat That Rocked",
    "year": 2009,
    "director": "Richard Curtis",
    "genre": "Comedy",
    "artworkUrl": "/posters/9ef836dc05b6aa04.webp"
  },
  {
    "title": "School of Rock",
    "year": 2003,
    "director": "Richard Linklater",
    "genre": "Comedy",
    "artworkUrl": "/posters/e7c37bdb8425b897.webp"
  },
  {
    "title": "Dungeons & Dragons: Honour Among Thieves",
    "year": 2023,
    "director": "John Francis Daley and Jonathan Goldstein",
    "genre": "Fantasy"
  },
  {
    "title": "Sinister",
    "year": 2012,
    "director": "Scott Derrickson",
    "genre": "Horror",
    "artworkUrl": "/posters/1e21e4000b72f8b6.webp"
  },
  {
    "title": "10 Cloverfield Lane",
    "year": 2016,
    "director": "Dan Trachtenberg",
    "genre": "Thriller",
    "artworkUrl": "/posters/7f3cac8c899f1f68.webp"
  },
  {
    "title": "Game Night",
    "year": 2018,
    "director": "John Francis Daley and Jonathan Goldstein",
    "genre": "Comedy"
  },
  {
    "title": "Prey",
    "year": 2022,
    "director": "Dan Trachtenberg",
    "genre": "Action"
  },
  {
    "title": "Predator: Badlands",
    "year": 2025,
    "director": "Dan Trachtenberg",
    "genre": "Action"
  },
  {
    "title": "Captain Fantastic",
    "year": 2016,
    "director": "Matt Ross",
    "genre": "Drama",
    "artworkUrl": "/posters/20b0bf094dfa29f5.webp"
  },
  {
    "title": "Hook",
    "year": 1991,
    "director": "Steven Spielberg",
    "genre": "Fantasy",
    "artworkUrl": "/posters/bec10bf545f93bca.webp"
  },
  {
    "title": "Hot Rod",
    "year": 2007,
    "director": "Akiva Schaffer",
    "genre": "Comedy",
    "artworkUrl": "/posters/5c2cf462a643bfb0.webp"
  },
  {
    "title": "Kung Fu Hustle",
    "year": 2004,
    "director": "Stephen Chow",
    "genre": "Comedy",
    "artworkUrl": "/posters/3c7b0357053ea8c5.webp"
  },
  {
    "title": "The Road",
    "year": 2009,
    "director": "John Hillcoat",
    "genre": "Drama",
    "artworkUrl": "/posters/3409b369f535c52b.webp"
  },
  {
    "title": "Project Hail Mary",
    "year": 2026,
    "director": "Phil Lord and Christopher Miller",
    "genre": "Sci-Fi"
  },
  {
    "title": "Reservoir Dogs",
    "year": 1992,
    "director": "Quentin Tarantino",
    "genre": "Crime",
    "artworkUrl": "/posters/7a34f8a7a91783d1.webp"
  },
  {
    "title": "Fruitvale Station",
    "year": 2013,
    "director": "Ryan Coogler",
    "genre": "Drama",
    "artworkUrl": "/posters/edbf2f6d390ae822.webp"
  },
  {
    "title": "Tropic Thunder",
    "year": 2008,
    "director": "Ben Stiller",
    "genre": "Comedy",
    "artworkUrl": "/posters/0caa9d68def5cafc.webp"
  },
  {
    "title": "Amadeus",
    "year": 1984,
    "director": "Milos Forman",
    "genre": "Drama",
    "artworkUrl": "/posters/de6fe17ed900b490.webp"
  },
  {
    "title": "Amelie",
    "year": 2001,
    "director": "Jean-Pierre Jeunet",
    "genre": "Romance",
    "artworkUrl": "/posters/f2bdebc59e819b96.webp"
  },
  {
    "title": "La Haine",
    "year": 1995,
    "director": "Mathieu Kassovitz",
    "genre": "Drama",
    "artworkUrl": "/posters/06aa9ff14c3dbe21.webp"
  },
  {
    "title": "Ran",
    "year": 1985,
    "director": "Akira Kurosawa",
    "genre": "War",
    "artworkUrl": "/posters/c98aa92740111194.webp"
  },
  {
    "title": "Hero",
    "year": 2002,
    "director": "Zhang Yimou",
    "genre": "Action",
    "artworkUrl": "/posters/e240027954652dbb.webp"
  },
  {
    "title": "Another Round",
    "year": 2020,
    "director": "Thomas Vinterberg",
    "genre": "Drama"
  },
  {
    "title": "Incendies",
    "year": 2010,
    "director": "Denis Villeneuve",
    "genre": "Drama",
    "artworkUrl": "/posters/11c77ec382ccf50c.webp"
  },
  {
    "title": "Marcel the Shell with Shoes On",
    "year": 2021,
    "director": "Dean Fleischer Camp",
    "genre": "Animation"
  },
  {
    "title": "Lars and the Real Girl",
    "year": 2007,
    "director": "Craig Gillespie",
    "genre": "Drama",
    "artworkUrl": "/posters/4cd3b4bc0cfca639.webp"
  },
  {
    "title": "The Before Trilogy",
    "year": 1995,
    "director": "Richard Linklater",
    "genre": "Romance"
  },
  {
    "title": "Three Colours Trilogy",
    "year": 1993,
    "director": "Krzysztof Kieslowski",
    "genre": "Drama"
  },
  {
    "title": "A Brighter Summer Day",
    "year": 1991,
    "director": "Edward Yang",
    "genre": "Drama",
    "artworkUrl": "/posters/d180041f5bafb467.webp"
  },
  {
    "title": "Autumn Sonata",
    "year": 1978,
    "director": "Ingmar Bergman",
    "genre": "Drama",
    "artworkUrl": "/posters/2ec020cc962f337d.webp"
  },
  {
    "title": "Tampopo",
    "year": 1985,
    "director": "Juzo Itami",
    "genre": "Comedy",
    "artworkUrl": "/posters/5b5b17000ba0c949.webp"
  },
  {
    "title": "Drive My Car",
    "year": 2021,
    "director": "Ryusuke Hamaguchi",
    "genre": "Drama"
  },
  {
    "title": "Sorcerer",
    "year": 1977,
    "director": "William Friedkin",
    "genre": "Thriller",
    "artworkUrl": "/posters/d21dc806f5ff4990.webp"
  },
  {
    "title": "The Fall",
    "year": 2006,
    "director": "Tarsem Singh",
    "genre": "Fantasy"
  },
  {
    "title": "Mandy",
    "year": 2018,
    "director": "Panos Cosmatos",
    "genre": "Horror"
  },
  {
    "title": "Minari",
    "year": 2020,
    "director": "Lee Isaac Chung",
    "genre": "Drama"
  },
  {
    "title": "Let the Right One In",
    "year": 2008,
    "director": "Tomas Alfredson",
    "genre": "Horror",
    "artworkUrl": "/posters/63957839d9ec7292.webp"
  },
  {
    "title": "Perfect Days",
    "year": 2023,
    "director": "Wim Wenders",
    "genre": "Drama"
  },
  {
    "title": "Redline",
    "year": 2009,
    "director": "Takeshi Koike",
    "genre": "Animation",
    "artworkUrl": "/posters/8e1977f892bccd7d.webp"
  },
  {
    "title": "Hundreds of Beavers",
    "year": 2022,
    "director": "Mike Cheslik",
    "genre": "Comedy"
  },
  {
    "title": "Kneecap",
    "year": 2024,
    "director": "Rich Peppiatt",
    "genre": "Drama"
  },
  {
    "title": "Flow",
    "year": 2024,
    "director": "Gints Zilbalodis",
    "genre": "Animation"
  },
  {
    "title": "The Assassination of Jesse James by the Coward Robert Ford",
    "year": 2007,
    "director": "Andrew Dominik",
    "genre": "Western",
    "artworkUrl": "/posters/901ce8e0b7fcf56f.webp"
  },
  {
    "title": "Cure",
    "year": 1997,
    "director": "Kiyoshi Kurosawa",
    "genre": "Thriller",
    "artworkUrl": "/posters/83671f865ba56f8e.webp"
  },
  {
    "title": "The Worst Person in the World",
    "year": 2021,
    "director": "Joachim Trier",
    "genre": "Drama"
  },
  {
    "title": "Children of Paradise",
    "year": 1945,
    "director": "Marcel Carne",
    "genre": "Drama",
    "artworkUrl": "/posters/99d713690e133a69.webp"
  },
  {
    "title": "Mishima: A Life in Four Chapters",
    "year": 1985,
    "director": "Paul Schrader",
    "genre": "Drama",
    "artworkUrl": "/posters/54d1a0eb25b96110.webp"
  },
  {
    "title": "Brazil",
    "year": 1985,
    "director": "Terry Gilliam",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/e51f0390e0211e16.webp"
  },
  {
    "title": "The Red Shoes",
    "year": 1948,
    "director": "Michael Powell and Emeric Pressburger",
    "genre": "Drama",
    "artworkUrl": "/posters/5178bc6f0de6a4b9.webp"
  },
  {
    "title": "Fallen Angels",
    "year": 1995,
    "director": "Wong Kar-wai",
    "genre": "Romance",
    "artworkUrl": "/posters/2aabb275fe073c8d.webp"
  },
  {
    "title": "Memories of Matsuko",
    "year": 2006,
    "director": "Tetsuya Nakashima",
    "genre": "Drama",
    "artworkUrl": "/posters/b7a58c148bffa5cc.webp"
  },
  {
    "title": "Shoplifters",
    "year": 2018,
    "director": "Hirokazu Kore-eda",
    "genre": "Drama"
  },
  {
    "title": "Decision to Leave",
    "year": 2022,
    "director": "Park Chan-wook",
    "genre": "Thriller"
  },
  {
    "title": "The Northman",
    "year": 2022,
    "director": "Robert Eggers",
    "genre": "Action"
  },
  {
    "title": "Good Morning",
    "year": 1959,
    "director": "Yasujiro Ozu",
    "genre": "Comedy",
    "artworkUrl": "/posters/0e41566b7a3a9d74.webp"
  },
  {
    "title": "Harakiri",
    "year": 1962,
    "director": "Masaki Kobayashi",
    "genre": "Drama",
    "artworkUrl": "/posters/461acddb6d2f331e.webp"
  },
  {
    "title": "Police Story",
    "year": 1985,
    "director": "Jackie Chan",
    "genre": "Action",
    "artworkUrl": "/posters/cd7d20774c5bcb64.webp"
  },
  {
    "title": "The Raid 2",
    "year": 2014,
    "director": "Gareth Evans",
    "genre": "Action",
    "artworkUrl": "/posters/5481cb7d200230bf.webp"
  },
  {
    "title": "Do the Right Thing",
    "year": 1989,
    "director": "Spike Lee",
    "genre": "Drama",
    "artworkUrl": "/posters/9125a05d17671608.webp"
  },
  {
    "title": "Z",
    "year": 1969,
    "director": "Costa-Gavras",
    "genre": "Thriller",
    "artworkUrl": "/posters/4e3020bd154bfe50.webp"
  },
  {
    "title": "An Elephant Sitting Still",
    "year": 2018,
    "director": "Hu Bo",
    "genre": "Drama"
  },
  {
    "title": "Chinatown",
    "year": 1974,
    "director": "Roman Polanski",
    "genre": "Crime",
    "artworkUrl": "/posters/bedf1ad6af8a83da.webp"
  },
  {
    "title": "Dog Day Afternoon",
    "year": 1975,
    "director": "Sidney Lumet",
    "genre": "Crime",
    "artworkUrl": "/posters/ab0a5bfd54f2eccd.webp"
  },
  {
    "title": "Eternity and a Day",
    "year": 1998,
    "director": "Theo Angelopoulos",
    "genre": "Drama",
    "artworkUrl": "/posters/129e929d57537b68.webp"
  },
  {
    "title": "Lilya 4-Ever",
    "year": 2002,
    "director": "Lukas Moodysson",
    "genre": "Drama",
    "artworkUrl": "/posters/56d1566e3b1dbd79.webp"
  },
  {
    "title": "Baraka",
    "year": 1992,
    "director": "Ron Fricke",
    "genre": "Documentary",
    "artworkUrl": "/posters/860324f4d117b72d.webp"
  },
  {
    "title": "Samsara",
    "year": 2011,
    "director": "Ron Fricke",
    "genre": "Documentary",
    "artworkUrl": "/posters/192e0e79df34010e.webp"
  },
  {
    "title": "Stop Making Sense",
    "year": 1984,
    "director": "Jonathan Demme",
    "genre": "Documentary",
    "artworkUrl": "/posters/0cd0879028e45a55.webp"
  },
  {
    "title": "Blade Runner: The Final Cut",
    "year": 1982,
    "director": "Ridley Scott",
    "genre": "Sci-Fi"
  },
  {
    "title": "The Wages of Fear",
    "year": 1953,
    "director": "Henri-Georges Clouzot",
    "genre": "Thriller",
    "artworkUrl": "/posters/5cb58de5bb48d861.webp"
  },
  {
    "title": "The Social Network",
    "year": 2010,
    "director": "David Fincher",
    "genre": "Drama",
    "artworkUrl": "/posters/21be47122933949a.webp"
  },
  {
    "title": "Zodiac",
    "year": 2007,
    "director": "David Fincher",
    "genre": "Thriller",
    "artworkUrl": "/posters/1ca53f97a53e8dfc.webp"
  },
  {
    "title": "Anatomy of a Fall",
    "year": 2023,
    "director": "Justine Triet",
    "genre": "Drama"
  },
  {
    "title": "The Zone of Interest",
    "year": 2023,
    "director": "Jonathan Glazer",
    "genre": "Drama"
  },
  {
    "title": "Green Room",
    "year": 2015,
    "director": "Jeremy Saulnier",
    "genre": "Thriller"
  },
  {
    "title": "Coherence",
    "year": 2013,
    "director": "James Ward Byrkit",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/c65692da4ef0ca0c.webp"
  },
  {
    "title": "Primer",
    "year": 2004,
    "director": "Shane Carruth",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/58dd6af580a8a0ac.webp"
  },
  {
    "title": "House of Flying Daggers",
    "year": 2004,
    "director": "Zhang Yimou",
    "genre": "Action",
    "artworkUrl": "/posters/11013d7ad8c4b5e6.webp"
  },
  {
    "title": "Se7en",
    "year": 1995,
    "director": "David Fincher",
    "genre": "Thriller",
    "artworkUrl": "/posters/4bc6ee3ebfc69e96.webp"
  },
  {
    "title": "Enter the Void",
    "year": 2009,
    "director": "Gaspar Noe",
    "genre": "Drama",
    "artworkUrl": "/posters/dacae4673d99a003.webp"
  },
  {
    "title": "Iron Man",
    "year": 2008,
    "director": "Jon Favreau",
    "genre": "Action",
    "artworkUrl": "/posters/51092725638d8eae.webp"
  },
  {
    "title": "The Incredible Hulk",
    "year": 2008,
    "director": "Louis Leterrier",
    "genre": "Action",
    "artworkUrl": "/posters/70266ce43430601b.webp"
  },
  {
    "title": "Iron Man 2",
    "year": 2010,
    "director": "Jon Favreau",
    "genre": "Action",
    "artworkUrl": "/posters/352a75ffbd0d99e0.webp"
  },
  {
    "title": "Thor",
    "year": 2011,
    "director": "Kenneth Branagh",
    "genre": "Action",
    "artworkUrl": "/posters/2ba938078ae49f1c.webp"
  },
  {
    "title": "Captain America: The First Avenger",
    "year": 2011,
    "director": "Joe Johnston",
    "genre": "Action",
    "artworkUrl": "/posters/5aeec9fdcb64ce87.webp"
  },
  {
    "title": "The Avengers",
    "year": 2012,
    "director": "Joss Whedon",
    "genre": "Action",
    "artworkUrl": "/posters/196ad876fc017f8e.webp"
  },
  {
    "title": "Iron Man 3",
    "year": 2013,
    "director": "Shane Black",
    "genre": "Action",
    "artworkUrl": "/posters/c75f15a0b4dd9a07.webp"
  },
  {
    "title": "Thor: The Dark World",
    "year": 2013,
    "director": "Alan Taylor",
    "genre": "Action",
    "artworkUrl": "/posters/05e5bd44fc0a5b45.webp"
  },
  {
    "title": "Captain America: The Winter Soldier",
    "year": 2014,
    "director": "Anthony and Joe Russo",
    "genre": "Action",
    "artworkUrl": "/posters/f4fd7f2dec6fc7cc.webp"
  },
  {
    "title": "Guardians of the Galaxy",
    "year": 2014,
    "director": "James Gunn",
    "genre": "Action",
    "artworkUrl": "/posters/35ea13dc590eeb83.webp"
  },
  {
    "title": "Avengers: Age of Ultron",
    "year": 2015,
    "director": "Joss Whedon",
    "genre": "Action",
    "artworkUrl": "/posters/93a6c57cad8f7528.webp"
  },
  {
    "title": "Ant-Man",
    "year": 2015,
    "director": "Peyton Reed",
    "genre": "Action",
    "artworkUrl": "/posters/b967aec88576f11b.webp"
  },
  {
    "title": "Captain America: Civil War",
    "year": 2016,
    "director": "Anthony and Joe Russo",
    "genre": "Action",
    "artworkUrl": "/posters/98dc314721bf4e14.webp"
  },
  {
    "title": "Doctor Strange",
    "year": 2016,
    "director": "Scott Derrickson",
    "genre": "Action",
    "artworkUrl": "/posters/47543331e5825f58.webp"
  },
  {
    "title": "Guardians of the Galaxy Vol. 2",
    "year": 2017,
    "director": "James Gunn",
    "genre": "Action",
    "artworkUrl": "/posters/2227623320df2a86.webp"
  },
  {
    "title": "Spider-Man: Homecoming",
    "year": 2017,
    "director": "Jon Watts",
    "genre": "Action"
  },
  {
    "title": "Thor: Ragnarok",
    "year": 2017,
    "director": "Taika Waititi",
    "genre": "Action"
  },
  {
    "title": "Black Panther",
    "year": 2018,
    "director": "Ryan Coogler",
    "genre": "Action"
  },
  {
    "title": "Avengers: Infinity War",
    "year": 2018,
    "director": "Anthony and Joe Russo",
    "genre": "Action"
  },
  {
    "title": "Ant-Man and the Wasp",
    "year": 2018,
    "director": "Peyton Reed",
    "genre": "Action"
  },
  {
    "title": "Captain Marvel",
    "year": 2019,
    "director": "Anna Boden and Ryan Fleck",
    "genre": "Action"
  },
  {
    "title": "Avengers: Endgame",
    "year": 2019,
    "director": "Anthony and Joe Russo",
    "genre": "Action"
  },
  {
    "title": "Spider-Man: Far From Home",
    "year": 2019,
    "director": "Jon Watts",
    "genre": "Action"
  },
  {
    "title": "Black Widow",
    "year": 2021,
    "director": "Cate Shortland",
    "genre": "Action"
  },
  {
    "title": "Shang-Chi and the Legend of the Ten Rings",
    "year": 2021,
    "director": "Destin Daniel Cretton",
    "genre": "Action"
  },
  {
    "title": "Eternals",
    "year": 2021,
    "director": "Chloe Zhao",
    "genre": "Action"
  },
  {
    "title": "Spider-Man: No Way Home",
    "year": 2021,
    "director": "Jon Watts",
    "genre": "Action"
  },
  {
    "title": "Doctor Strange in the Multiverse of Madness",
    "year": 2022,
    "director": "Sam Raimi",
    "genre": "Action"
  },
  {
    "title": "Thor: Love and Thunder",
    "year": 2022,
    "director": "Taika Waititi",
    "genre": "Action"
  },
  {
    "title": "Black Panther: Wakanda Forever",
    "year": 2022,
    "director": "Ryan Coogler",
    "genre": "Action"
  },
  {
    "title": "Guardians of the Galaxy Vol. 3",
    "year": 2023,
    "director": "James Gunn",
    "genre": "Action"
  },
  {
    "title": "The Marvels",
    "year": 2023,
    "director": "Nia DaCosta",
    "genre": "Action"
  },
  {
    "title": "Deadpool & Wolverine",
    "year": 2024,
    "director": "Shawn Levy",
    "genre": "Action"
  },
  {
    "title": "Spider-Man",
    "year": 2002,
    "director": "Sam Raimi",
    "genre": "Action",
    "artworkUrl": "/posters/f8d8cd2fbff49663.webp"
  },
  {
    "title": "Spider-Man 2",
    "year": 2004,
    "director": "Sam Raimi",
    "genre": "Action",
    "artworkUrl": "/posters/adb71b774aab8062.webp"
  },
  {
    "title": "X-Men",
    "year": 2000,
    "director": "Bryan Singer",
    "genre": "Action",
    "artworkUrl": "/posters/c7f8c746a37a2d9b.webp"
  },
  {
    "title": "X2",
    "year": 2003,
    "director": "Bryan Singer",
    "genre": "Action",
    "artworkUrl": "/posters/7668fd556cea3b90.webp"
  },
  {
    "title": "Logan",
    "year": 2017,
    "director": "James Mangold",
    "genre": "Action",
    "artworkUrl": "/posters/8580e89050013866.webp"
  },
  {
    "title": "Deadpool",
    "year": 2016,
    "director": "Tim Miller",
    "genre": "Action",
    "artworkUrl": "/posters/ba8bbb73045e2be5.webp"
  },
  {
    "title": "The Dark Knight",
    "year": 2008,
    "director": "Christopher Nolan",
    "genre": "Action",
    "artworkUrl": "/posters/502fe68fb70f7dbe.webp"
  },
  {
    "title": "Batman Begins",
    "year": 2005,
    "director": "Christopher Nolan",
    "genre": "Action",
    "artworkUrl": "/posters/b2d596dbfd5c2f31.webp"
  },
  {
    "title": "The Dark Knight Rises",
    "year": 2012,
    "director": "Christopher Nolan",
    "genre": "Action",
    "artworkUrl": "/posters/9a297671bab98e4f.webp"
  },
  {
    "title": "Man of Steel",
    "year": 2013,
    "director": "Zack Snyder",
    "genre": "Action",
    "artworkUrl": "/posters/bce3976590b4d905.webp"
  },
  {
    "title": "Wonder Woman",
    "year": 2017,
    "director": "Patty Jenkins",
    "genre": "Action",
    "artworkUrl": "/posters/903949738383f01f.webp"
  },
  {
    "title": "Joker",
    "year": 2019,
    "director": "Todd Phillips",
    "genre": "Drama"
  },
  {
    "title": "The Batman",
    "year": 2022,
    "director": "Matt Reeves",
    "genre": "Action"
  },
  {
    "title": "Star Wars: Episode IV - A New Hope",
    "year": 1977,
    "director": "George Lucas",
    "genre": "Sci-Fi"
  },
  {
    "title": "The Empire Strikes Back",
    "year": 1980,
    "director": "Irvin Kershner",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/ad5910f91f3d390d.webp"
  },
  {
    "title": "Return of the Jedi",
    "year": 1983,
    "director": "Richard Marquand",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/83d0a3864d10c83a.webp"
  },
  {
    "title": "Star Wars: The Force Awakens",
    "year": 2015,
    "director": "J.J. Abrams",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/a1ceccf54cc7ad2d.webp"
  },
  {
    "title": "Rogue One: A Star Wars Story",
    "year": 2016,
    "director": "Gareth Edwards",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/7291655a1845fd13.webp"
  },
  {
    "title": "The Lord of the Rings: The Fellowship of the Ring",
    "year": 2001,
    "director": "Peter Jackson",
    "genre": "Fantasy",
    "artworkUrl": "/posters/d3b5f9e42d4e5d6d.webp"
  },
  {
    "title": "The Lord of the Rings: The Two Towers",
    "year": 2002,
    "director": "Peter Jackson",
    "genre": "Fantasy",
    "artworkUrl": "/posters/a99a7a8218e49f94.webp"
  },
  {
    "title": "The Lord of the Rings: The Return of the King",
    "year": 2003,
    "director": "Peter Jackson",
    "genre": "Fantasy",
    "artworkUrl": "/posters/07bdbaf355ffceb1.webp"
  },
  {
    "title": "Harry Potter and the Philosopher's Stone",
    "year": 2001,
    "director": "Chris Columbus",
    "genre": "Fantasy",
    "artworkUrl": "/posters/d5619307d61263e8.webp"
  },
  {
    "title": "Harry Potter and the Prisoner of Azkaban",
    "year": 2004,
    "director": "Alfonso Cuaron",
    "genre": "Fantasy",
    "artworkUrl": "/posters/c9ef3871d99542f1.webp"
  },
  {
    "title": "Harry Potter and the Deathly Hallows: Part 2",
    "year": 2011,
    "director": "David Yates",
    "genre": "Fantasy",
    "artworkUrl": "/posters/201c1f11335295c2.webp"
  },
  {
    "title": "Jurassic Park",
    "year": 1993,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/ccf63cd52f85fc75.webp"
  },
  {
    "title": "The Matrix",
    "year": 1999,
    "director": "Lana and Lilly Wachowski",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/8d0cfa6b5ff96c2d.webp"
  },
  {
    "title": "Toy Story",
    "year": 1995,
    "director": "John Lasseter",
    "genre": "Animation",
    "artworkUrl": "/posters/4bd801fb94bde335.webp"
  },
  {
    "title": "Toy Story 3",
    "year": 2010,
    "director": "Lee Unkrich",
    "genre": "Animation",
    "artworkUrl": "/posters/2f7482b8737e5c7f.webp"
  },
  {
    "title": "Finding Nemo",
    "year": 2003,
    "director": "Andrew Stanton",
    "genre": "Animation",
    "artworkUrl": "/posters/a39011d4e0434e55.webp"
  },
  {
    "title": "The Incredibles",
    "year": 2004,
    "director": "Brad Bird",
    "genre": "Animation",
    "artworkUrl": "/posters/7bd59cf0282def0d.webp"
  },
  {
    "title": "WALL-E",
    "year": 2008,
    "director": "Andrew Stanton",
    "genre": "Animation",
    "artworkUrl": "/posters/2c3fac8d3369b6d9.webp"
  },
  {
    "title": "Up",
    "year": 2009,
    "director": "Pete Docter",
    "genre": "Animation",
    "artworkUrl": "/posters/23dca71514643d38.webp"
  },
  {
    "title": "Inside Out",
    "year": 2015,
    "director": "Pete Docter",
    "genre": "Animation",
    "artworkUrl": "/posters/a2e117370ddd03ca.webp"
  },
  {
    "title": "Coco",
    "year": 2017,
    "director": "Lee Unkrich",
    "genre": "Animation"
  },
  {
    "title": "Soul",
    "year": 2020,
    "director": "Pete Docter",
    "genre": "Animation"
  },
  {
    "title": "Inception",
    "year": 2010,
    "director": "Christopher Nolan",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/b75bcfefc6f9e205.webp"
  },
  {
    "title": "Interstellar",
    "year": 2014,
    "director": "Christopher Nolan",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/e7d680a97d23fabc.webp"
  },
  {
    "title": "Dunkirk",
    "year": 2017,
    "director": "Christopher Nolan",
    "genre": "War",
    "artworkUrl": "/posters/d70a3d3878453a35.webp"
  },
  {
    "title": "Tenet",
    "year": 2020,
    "director": "Christopher Nolan",
    "genre": "Sci-Fi"
  },
  {
    "title": "Oppenheimer",
    "year": 2023,
    "director": "Christopher Nolan",
    "genre": "Drama"
  },
  {
    "title": "Pulp Fiction",
    "year": 1994,
    "director": "Quentin Tarantino",
    "genre": "Crime",
    "artworkUrl": "/posters/a0913341aa9616a6.webp"
  },
  {
    "title": "Kill Bill: Vol. 1",
    "year": 2003,
    "director": "Quentin Tarantino",
    "genre": "Action",
    "artworkUrl": "/posters/a0152124ef4cf27c.webp"
  },
  {
    "title": "Inglourious Basterds",
    "year": 2009,
    "director": "Quentin Tarantino",
    "genre": "War",
    "artworkUrl": "/posters/8c6a7a902d7a33f9.webp"
  },
  {
    "title": "Django Unchained",
    "year": 2012,
    "director": "Quentin Tarantino",
    "genre": "Western",
    "artworkUrl": "/posters/c9a6720e50fff4ee.webp"
  },
  {
    "title": "Once Upon a Time in Hollywood",
    "year": 2019,
    "director": "Quentin Tarantino",
    "genre": "Drama"
  },
  {
    "title": "Fight Club",
    "year": 1999,
    "director": "David Fincher",
    "genre": "Drama",
    "artworkUrl": "/posters/f13540e603806a83.webp"
  },
  {
    "title": "Gone Girl",
    "year": 2014,
    "director": "David Fincher",
    "genre": "Thriller",
    "artworkUrl": "/posters/188ed7ed514c3a04.webp"
  },
  {
    "title": "Get Out",
    "year": 2017,
    "director": "Jordan Peele",
    "genre": "Horror",
    "artworkUrl": "/posters/0887c5a4847097cd.webp"
  },
  {
    "title": "Us",
    "year": 2019,
    "director": "Jordan Peele",
    "genre": "Horror"
  },
  {
    "title": "A Quiet Place",
    "year": 2018,
    "director": "John Krasinski",
    "genre": "Horror"
  },
  {
    "title": "It",
    "year": 2017,
    "director": "Andy Muschietti",
    "genre": "Horror"
  },
  {
    "title": "The Conjuring",
    "year": 2013,
    "director": "James Wan",
    "genre": "Horror",
    "artworkUrl": "/posters/f492c577353da6f2.webp"
  },
  {
    "title": "Spider-Man: Into the Spider-Verse",
    "year": 2018,
    "director": "Bob Persichetti, Peter Ramsey and Rodney Rothman",
    "genre": "Animation"
  },
  {
    "title": "Shrek",
    "year": 2001,
    "director": "Andrew Adamson and Vicky Jenson",
    "genre": "Animation",
    "artworkUrl": "/posters/9fb81427fa9ee19e.webp"
  },
  {
    "title": "The Lion King",
    "year": 1994,
    "director": "Roger Allers and Rob Minkoff",
    "genre": "Animation",
    "artworkUrl": "/posters/3802dc0681210ac4.webp"
  },
  {
    "title": "Gladiator",
    "year": 2000,
    "director": "Ridley Scott",
    "genre": "Action",
    "artworkUrl": "/posters/5f6b7b9cae1d7d7c.webp"
  },
  {
    "title": "Top Gun: Maverick",
    "year": 2022,
    "director": "Joseph Kosinski",
    "genre": "Action"
  },
  {
    "title": "John Wick",
    "year": 2014,
    "director": "Chad Stahelski",
    "genre": "Action",
    "artworkUrl": "/posters/65b11acfefa31f9c.webp"
  },
  {
    "title": "The Terminator",
    "year": 1984,
    "director": "James Cameron",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/6d7ebc4ba0dee5cf.webp"
  },
  {
    "title": "Terminator 2: Judgment Day",
    "year": 1991,
    "director": "James Cameron",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/daee59fe8f2228ae.webp"
  },
  {
    "title": "Alien",
    "year": 1979,
    "director": "Ridley Scott",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/12bd09893c8a9c8c.webp"
  },
  {
    "title": "Aliens",
    "year": 1986,
    "director": "James Cameron",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/ed5312fa8dfda4d2.webp"
  },
  {
    "title": "Jaws",
    "year": 1975,
    "director": "Steven Spielberg",
    "genre": "Thriller",
    "artworkUrl": "/posters/ab940b57de91e362.webp"
  },
  {
    "title": "E.T. the Extra-Terrestrial",
    "year": 1982,
    "director": "Steven Spielberg",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/e61dae1813b8830c.webp"
  },
  {
    "title": "Back to the Future",
    "year": 1985,
    "director": "Robert Zemeckis",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/0e2cfd84db1d37e1.webp"
  },
  {
    "title": "Titanic",
    "year": 1997,
    "director": "James Cameron",
    "genre": "Romance",
    "artworkUrl": "/posters/3e517a9e64681041.webp"
  },
  {
    "title": "Avatar",
    "year": 2009,
    "director": "James Cameron",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/dcc857269ead7204.webp"
  },
  {
    "title": "Mission: Impossible",
    "year": 1996,
    "director": "Brian De Palma",
    "genre": "Action",
    "artworkUrl": "/posters/10949d16567309b3.webp"
  },
  {
    "title": "Mission: Impossible - Fallout",
    "year": 2018,
    "director": "Christopher McQuarrie",
    "genre": "Action"
  },
  {
    "title": "Casino Royale",
    "year": 2006,
    "director": "Martin Campbell",
    "genre": "Action",
    "artworkUrl": "/posters/677973790178d897.webp"
  },
  {
    "title": "Skyfall",
    "year": 2012,
    "director": "Sam Mendes",
    "genre": "Action",
    "artworkUrl": "/posters/7020d3c80b09b70c.webp"
  },
  {
    "title": "Frozen",
    "year": 2013,
    "director": "Chris Buck and Jennifer Lee",
    "genre": "Animation",
    "artworkUrl": "/posters/cf92d2b824f495d4.webp"
  },
  {
    "title": "Forrest Gump",
    "year": 1994,
    "director": "Robert Zemeckis",
    "genre": "Drama",
    "artworkUrl": "/posters/84e0c682858108b0.webp"
  },
  {
    "title": "The Shawshank Redemption",
    "year": 1994,
    "director": "Frank Darabont",
    "genre": "Drama",
    "artworkUrl": "/posters/b18f3b6110c72e39.webp"
  },
  {
    "title": "Goodfellas",
    "year": 1990,
    "director": "Martin Scorsese",
    "genre": "Crime",
    "artworkUrl": "/posters/973a1ea2cf0c3465.webp"
  },
  {
    "title": "The Godfather",
    "year": 1972,
    "director": "Francis Ford Coppola",
    "genre": "Crime",
    "artworkUrl": "/posters/dff19e7db8149edd.webp"
  },
  {
    "title": "The Godfather Part II",
    "year": 1974,
    "director": "Francis Ford Coppola",
    "genre": "Crime",
    "artworkUrl": "/posters/67197b93e4aebd1c.webp"
  },
  {
    "title": "Taxi Driver",
    "year": 1976,
    "director": "Martin Scorsese",
    "genre": "Crime",
    "artworkUrl": "/posters/5f14d5fbb0142363.webp"
  },
  {
    "title": "Raging Bull",
    "year": 1980,
    "director": "Martin Scorsese",
    "genre": "Drama",
    "artworkUrl": "/posters/043288d0c3d6305c.webp"
  },
  {
    "title": "The Departed",
    "year": 2006,
    "director": "Martin Scorsese",
    "genre": "Crime",
    "artworkUrl": "/posters/ed3acd870483ec6e.webp"
  },
  {
    "title": "The Wolf of Wall Street",
    "year": 2013,
    "director": "Martin Scorsese",
    "genre": "Drama",
    "artworkUrl": "/posters/539fced3267d6d69.webp"
  },
  {
    "title": "Casino",
    "year": 1995,
    "director": "Martin Scorsese",
    "genre": "Crime",
    "artworkUrl": "/posters/e25b6b790a752ccd.webp"
  },
  {
    "title": "Apocalypse Now",
    "year": 1979,
    "director": "Francis Ford Coppola",
    "genre": "War",
    "artworkUrl": "/posters/86fca52852f5b34a.webp"
  },
  {
    "title": "Schindler's List",
    "year": 1993,
    "director": "Steven Spielberg",
    "genre": "War",
    "artworkUrl": "/posters/5cbc0634901ce6e2.webp"
  },
  {
    "title": "Saving Private Ryan",
    "year": 1998,
    "director": "Steven Spielberg",
    "genre": "War",
    "artworkUrl": "/posters/9d9843e88248a4c3.webp"
  },
  {
    "title": "Pather Panchali",
    "year": 1955,
    "director": "Satyajit Ray",
    "genre": "Drama",
    "artworkUrl": "/posters/5d429da4fb6451f5.webp"
  },
  {
    "title": "Lagaan",
    "year": 2001,
    "director": "Ashutosh Gowariker",
    "genre": "Drama"
  },
  {
    "title": "RRR",
    "year": 2022,
    "director": "S.S. Rajamouli",
    "genre": "Action"
  },
  {
    "title": "The White Balloon",
    "year": 1995,
    "director": "Jafar Panahi",
    "genre": "Drama",
    "artworkUrl": "/posters/4bd40bf90658e881.webp"
  },
  {
    "title": "This Is Not a Film",
    "year": 2011,
    "director": "Jafar Panahi",
    "genre": "Documentary",
    "artworkUrl": "/posters/6ab2ea25a2164d3d.webp"
  },
  {
    "title": "No Bears",
    "year": 2022,
    "director": "Jafar Panahi",
    "genre": "Drama"
  },
  {
    "title": "Uzak",
    "year": 2002,
    "director": "Nuri Bilge Ceylan",
    "genre": "Drama"
  },
  {
    "title": "Winter Sleep",
    "year": 2014,
    "director": "Nuri Bilge Ceylan",
    "genre": "Drama",
    "artworkUrl": "/posters/a5a28fca9d64ed09.webp"
  },
  {
    "title": "Battleship Potemkin",
    "year": 1925,
    "director": "Sergei Eisenstein",
    "genre": "War",
    "artworkUrl": "/posters/5fca5f8f9066f21d.webp"
  },
  {
    "title": "Man with a Movie Camera",
    "year": 1929,
    "director": "Dziga Vertov",
    "genre": "Documentary",
    "artworkUrl": "/posters/073ca54e76039677.webp"
  },
  {
    "title": "Leviathan",
    "year": 2014,
    "director": "Andrey Zvyagintsev",
    "genre": "Drama",
    "artworkUrl": "/posters/f62e48a6ab0d7f3a.webp"
  },
  {
    "title": "Loveless",
    "year": 2017,
    "director": "Andrey Zvyagintsev",
    "genre": "Drama",
    "artworkUrl": "/posters/ea09585888e65361.webp"
  },
  {
    "title": "Force Majeure",
    "year": 2014,
    "director": "Ruben Ostlund",
    "genre": "Comedy",
    "artworkUrl": "/posters/b433e6ac1b67a5cc.webp"
  },
  {
    "title": "The Square",
    "year": 2017,
    "director": "Ruben Ostlund",
    "genre": "Comedy"
  },
  {
    "title": "Triangle of Sadness",
    "year": 2022,
    "director": "Ruben Ostlund",
    "genre": "Comedy"
  },
  {
    "title": "Adam's Apples",
    "year": 2005,
    "director": "Anders Thomas Jensen",
    "genre": "Comedy",
    "artworkUrl": "/posters/07214fb395b06c2b.webp"
  },
  {
    "title": "Run Lola Run",
    "year": 1998,
    "director": "Tom Tykwer",
    "genre": "Thriller",
    "artworkUrl": "/posters/e0a7d909099d3fd0.webp"
  },
  {
    "title": "Das Boot",
    "year": 1981,
    "director": "Wolfgang Petersen",
    "genre": "War",
    "artworkUrl": "/posters/c6bfda34492a0f8f.webp"
  },
  {
    "title": "The Lives of Others",
    "year": 2006,
    "director": "Florian Henckel von Donnersmarck",
    "genre": "Drama",
    "artworkUrl": "/posters/8e904377b16c4da9.webp"
  },
  {
    "title": "Downfall",
    "year": 2004,
    "director": "Oliver Hirschbiegel",
    "genre": "War",
    "artworkUrl": "/posters/d9c7e45cbc0e725e.webp"
  },
  {
    "title": "Good Bye Lenin!",
    "year": 2003,
    "director": "Wolfgang Becker",
    "genre": "Comedy",
    "artworkUrl": "/posters/55fc7e39abab49e3.webp"
  },
  {
    "title": "Volver",
    "year": 2006,
    "director": "Pedro Almodovar",
    "genre": "Drama",
    "artworkUrl": "/posters/5aa1e99612f46e53.webp"
  },
  {
    "title": "All About My Mother",
    "year": 1999,
    "director": "Pedro Almodovar",
    "genre": "Drama",
    "artworkUrl": "/posters/8bbdefb3c02d6665.webp"
  },
  {
    "title": "Talk to Her",
    "year": 2002,
    "director": "Pedro Almodovar",
    "genre": "Drama",
    "artworkUrl": "/posters/0ef3cd0ce92ec6e8.webp"
  },
  {
    "title": "The Skin I Live In",
    "year": 2011,
    "director": "Pedro Almodovar",
    "genre": "Thriller",
    "artworkUrl": "/posters/5da5d91f9a2fa4e0.webp"
  },
  {
    "title": "The Orphanage",
    "year": 2007,
    "director": "J.A. Bayona",
    "genre": "Horror",
    "artworkUrl": "/posters/b4337b59c68f411b.webp"
  },
  {
    "title": "Birdman",
    "year": 2014,
    "director": "Alejandro G. Inarritu",
    "genre": "Comedy",
    "artworkUrl": "/posters/21bf1a692d28fd7a.webp"
  },
  {
    "title": "The Revenant",
    "year": 2015,
    "director": "Alejandro G. Inarritu",
    "genre": "Drama",
    "artworkUrl": "/posters/0a188cccd02fe95e.webp"
  },
  {
    "title": "Central Station",
    "year": 1998,
    "director": "Walter Salles",
    "genre": "Drama",
    "artworkUrl": "/posters/e951ccd5bae538e3.webp"
  },
  {
    "title": "The Secret in Their Eyes",
    "year": 2009,
    "director": "Juan Jose Campanella",
    "genre": "Thriller",
    "artworkUrl": "/posters/65f6b090f92ca70f.webp"
  },
  {
    "title": "Raise the Red Lantern",
    "year": 1991,
    "director": "Zhang Yimou",
    "genre": "Drama",
    "artworkUrl": "/posters/23b0caa410f001ed.webp"
  },
  {
    "title": "Farewell My Concubine",
    "year": 1993,
    "director": "Chen Kaige",
    "genre": "Drama",
    "artworkUrl": "/posters/31822dd2d3526098.webp"
  },
  {
    "title": "Crouching Tiger, Hidden Dragon",
    "year": 2000,
    "director": "Ang Lee",
    "genre": "Action",
    "artworkUrl": "/posters/235244e6ee1f7c1b.webp"
  },
  {
    "title": "The Wandering Earth",
    "year": 2019,
    "director": "Frant Gwo",
    "genre": "Sci-Fi"
  },
  {
    "title": "Infernal Affairs",
    "year": 2002,
    "director": "Andrew Lau and Alan Mak",
    "genre": "Crime",
    "artworkUrl": "/posters/e7324333d9e52c29.webp"
  },
  {
    "title": "A Touch of Zen",
    "year": 1971,
    "director": "King Hu",
    "genre": "Action",
    "artworkUrl": "/posters/545755a7fc465b8a.webp"
  },
  {
    "title": "Departures",
    "year": 2008,
    "director": "Yojiro Takita",
    "genre": "Drama",
    "artworkUrl": "/posters/5f925b3cca752e8d.webp"
  },
  {
    "title": "Godzilla",
    "year": 1954,
    "director": "Ishiro Honda",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/1cd5d966eb4a5ff0.webp"
  },
  {
    "title": "Shin Godzilla",
    "year": 2016,
    "director": "Hideaki Anno and Shinji Higuchi",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/745c8bbdf36b99d3.webp"
  },
  {
    "title": "Kikujiro",
    "year": 1999,
    "director": "Takeshi Kitano",
    "genre": "Comedy",
    "artworkUrl": "/posters/27bd481c7bf42fb0.webp"
  },
  {
    "title": "Hana-bi",
    "year": 1997,
    "director": "Takeshi Kitano",
    "genre": "Crime"
  },
  {
    "title": "After Life",
    "year": 1998,
    "director": "Hirokazu Kore-eda",
    "genre": "Drama",
    "artworkUrl": "/posters/be30d2259b9c7d11.webp"
  },
  {
    "title": "Nobody Knows",
    "year": 2004,
    "director": "Hirokazu Kore-eda",
    "genre": "Drama",
    "artworkUrl": "/posters/1b23dc0bd73e7922.webp"
  },
  {
    "title": "Like Father, Like Son",
    "year": 2013,
    "director": "Hirokazu Kore-eda",
    "genre": "Drama",
    "artworkUrl": "/posters/a088b7f0792aaf07.webp"
  },
  {
    "title": "Train to Busan",
    "year": 2016,
    "director": "Yeon Sang-ho",
    "genre": "Horror",
    "artworkUrl": "/posters/ebe9291656c52b08.webp"
  },
  {
    "title": "The Wailing",
    "year": 2016,
    "director": "Na Hong-jin",
    "genre": "Horror",
    "artworkUrl": "/posters/18c8dea7bb97818e.webp"
  },
  {
    "title": "I Saw the Devil",
    "year": 2010,
    "director": "Kim Jee-woon",
    "genre": "Thriller",
    "artworkUrl": "/posters/e9cc321d608229a8.webp"
  },
  {
    "title": "A Tale of Two Sisters",
    "year": 2003,
    "director": "Kim Jee-woon",
    "genre": "Horror",
    "artworkUrl": "/posters/88c96d2b458c8981.webp"
  },
  {
    "title": "The Housemaid",
    "year": 1960,
    "director": "Kim Ki-young",
    "genre": "Thriller",
    "artworkUrl": "/posters/4a4e20caf1becf01.webp"
  },
  {
    "title": "Les Diaboliques",
    "year": 1955,
    "director": "Henri-Georges Clouzot",
    "genre": "Thriller"
  },
  {
    "title": "The Artist",
    "year": 2011,
    "director": "Michel Hazanavicius",
    "genre": "Comedy",
    "artworkUrl": "/posters/bdf581094a647f34.webp"
  },
  {
    "title": "Blue Is the Warmest Colour",
    "year": 2013,
    "director": "Abdellatif Kechiche",
    "genre": "Romance"
  },
  {
    "title": "Holy Motors",
    "year": 2012,
    "director": "Leos Carax",
    "genre": "Fantasy",
    "artworkUrl": "/posters/daa7ed8516944d43.webp"
  },
  {
    "title": "The Class",
    "year": 2008,
    "director": "Laurent Cantet",
    "genre": "Drama",
    "artworkUrl": "/posters/7691e8fce3c3b813.webp"
  },
  {
    "title": "A Prophet",
    "year": 2009,
    "director": "Jacques Audiard",
    "genre": "Crime",
    "artworkUrl": "/posters/8038f9e9dc554445.webp"
  },
  {
    "title": "Rust and Bone",
    "year": 2012,
    "director": "Jacques Audiard",
    "genre": "Drama",
    "artworkUrl": "/posters/0a4fb15a79be0b88.webp"
  },
  {
    "title": "The Conformist",
    "year": 1970,
    "director": "Bernardo Bertolucci",
    "genre": "Drama",
    "artworkUrl": "/posters/6354431a3f91fcf0.webp"
  },
  {
    "title": "Last Tango in Paris",
    "year": 1972,
    "director": "Bernardo Bertolucci",
    "genre": "Drama",
    "artworkUrl": "/posters/a0b9721d968d1fee.webp"
  },
  {
    "title": "Deep Red",
    "year": 1975,
    "director": "Dario Argento",
    "genre": "Horror",
    "artworkUrl": "/posters/dc5e13e4a4414ccf.webp"
  },
  {
    "title": "Gomorrah",
    "year": 2008,
    "director": "Matteo Garrone",
    "genre": "Crime",
    "artworkUrl": "/posters/98ec478999387826.webp"
  },
  {
    "title": "Ida",
    "year": 2013,
    "director": "Pawel Pawlikowski",
    "genre": "Drama",
    "artworkUrl": "/posters/c5e42292aa624bdc.webp"
  },
  {
    "title": "Cold War",
    "year": 2018,
    "director": "Pawel Pawlikowski",
    "genre": "Romance"
  },
  {
    "title": "Son of Saul",
    "year": 2015,
    "director": "Laszlo Nemes",
    "genre": "War",
    "artworkUrl": "/posters/95714dbe1f051247.webp"
  },
  {
    "title": "Rosetta",
    "year": 1999,
    "director": "Jean-Pierre and Luc Dardenne",
    "genre": "Drama",
    "artworkUrl": "/posters/a06189018517104b.webp"
  },
  {
    "title": "The Kid with a Bike",
    "year": 2011,
    "director": "Jean-Pierre and Luc Dardenne",
    "genre": "Drama",
    "artworkUrl": "/posters/8d91b6c50db9f172.webp"
  },
  {
    "title": "The Diving Bell and the Butterfly",
    "year": 2007,
    "director": "Julian Schnabel",
    "genre": "Drama",
    "artworkUrl": "/posters/83a97b60fbc1a6e2.webp"
  },
  {
    "title": "Wild Tales",
    "year": 2014,
    "director": "Damian Szifron",
    "genre": "Comedy",
    "artworkUrl": "/posters/be95d22aac4ec88e.webp"
  },
  {
    "title": "The Great Dictator",
    "year": 1940,
    "director": "Charlie Chaplin",
    "genre": "Comedy",
    "artworkUrl": "/posters/b88b21dfd3524007.webp"
  },
  {
    "title": "Modern Times",
    "year": 1936,
    "director": "Charlie Chaplin",
    "genre": "Comedy",
    "artworkUrl": "/posters/b39372f02e872051.webp"
  },
  {
    "title": "City Lights",
    "year": 1931,
    "director": "Charlie Chaplin",
    "genre": "Comedy",
    "artworkUrl": "/posters/17eb30ae96146585.webp"
  },
  {
    "title": "Ivan's Childhood",
    "year": 1962,
    "director": "Andrei Tarkovsky",
    "genre": "War",
    "artworkUrl": "/posters/c2aa69fc02c2fb7f.webp"
  },
  {
    "title": "The American Friend",
    "year": 1977,
    "director": "Wim Wenders",
    "genre": "Thriller",
    "artworkUrl": "/posters/ac173be76b127448.webp"
  },
  {
    "title": "I Am Cuba",
    "year": 1964,
    "director": "Mikhail Kalatozov",
    "genre": "Drama",
    "artworkUrl": "/posters/0464a73442e960c0.webp"
  },
  {
    "title": "The Cranes Are Flying",
    "year": 1957,
    "director": "Mikhail Kalatozov",
    "genre": "War",
    "artworkUrl": "/posters/395e21f2adb79dc0.webp"
  },
  {
    "title": "Timbuktu",
    "year": 2014,
    "director": "Abderrahmane Sissako",
    "genre": "Drama",
    "artworkUrl": "/posters/6d19373651cbbcc0.webp"
  },
  {
    "title": "Tsotsi",
    "year": 2005,
    "director": "Gavin Hood",
    "genre": "Drama",
    "artworkUrl": "/posters/9a0fadc104e81d51.webp"
  },
  {
    "title": "The Scent of Green Papaya",
    "year": 1993,
    "director": "Tran Anh Hung",
    "genre": "Drama",
    "artworkUrl": "/posters/d7ec382230610bb4.webp"
  },
  {
    "title": "Fanny and Alexander",
    "year": 1982,
    "director": "Ingmar Bergman",
    "genre": "Drama"
  },
  {
    "title": "Scenes from a Marriage",
    "year": 1973,
    "director": "Ingmar Bergman",
    "genre": "Drama",
    "artworkUrl": "/posters/7566e76bcc77aa49.webp"
  },
  {
    "title": "Full Metal Jacket",
    "year": 1987,
    "director": "Stanley Kubrick",
    "genre": "War",
    "artworkUrl": "/posters/79d5703571d1bc2e.webp"
  },
  {
    "title": "Eyes Wide Shut",
    "year": 1999,
    "director": "Stanley Kubrick",
    "genre": "Drama",
    "artworkUrl": "/posters/672e31000b9fcfa6.webp"
  },
  {
    "title": "Dr. Strangelove",
    "year": 1964,
    "director": "Stanley Kubrick",
    "genre": "Comedy"
  },
  {
    "title": "Nostalghia",
    "year": 1983,
    "director": "Andrei Tarkovsky",
    "genre": "Drama"
  },
  {
    "title": "The Thin Red Line",
    "year": 1998,
    "director": "Terrence Malick",
    "genre": "War",
    "artworkUrl": "/posters/ae2234e9311c5d3a.webp"
  },
  {
    "title": "A Hidden Life",
    "year": 2019,
    "director": "Terrence Malick",
    "genre": "Drama"
  },
  {
    "title": "Woyzeck",
    "year": 1979,
    "director": "Werner Herzog",
    "genre": "Drama",
    "artworkUrl": "/posters/1ce3588d66e2fde8.webp"
  },
  {
    "title": "Cave of Forgotten Dreams",
    "year": 2010,
    "director": "Werner Herzog",
    "genre": "Documentary",
    "artworkUrl": "/posters/90e587fb0f47898b.webp"
  },
  {
    "title": "Russian Ark",
    "year": 2002,
    "director": "Alexander Sokurov",
    "genre": "Drama",
    "artworkUrl": "/posters/5f18cdd1e782a1f5.webp"
  },
  {
    "title": "Antichrist",
    "year": 2009,
    "director": "Lars von Trier",
    "genre": "Horror",
    "artworkUrl": "/posters/9119f37e21c67331.webp"
  },
  {
    "title": "The House That Jack Built",
    "year": 2018,
    "director": "Lars von Trier",
    "genre": "Horror"
  },
  {
    "title": "Cache",
    "year": 2005,
    "director": "Michael Haneke",
    "genre": "Thriller",
    "artworkUrl": "/posters/14ebf482b3564e44.webp"
  },
  {
    "title": "Buena Vista Social Club",
    "year": 1999,
    "director": "Wim Wenders",
    "genre": "Documentary",
    "artworkUrl": "/posters/fa532cd4bb2e33be.webp"
  },
  {
    "title": "Wild at Heart",
    "year": 1990,
    "director": "David Lynch",
    "genre": "Crime",
    "artworkUrl": "/posters/e8bae652d48db471.webp"
  },
  {
    "title": "Lost Highway",
    "year": 1997,
    "director": "David Lynch",
    "genre": "Thriller",
    "artworkUrl": "/posters/9e22a1583bd3163a.webp"
  },
  {
    "title": "Twin Peaks: Fire Walk with Me",
    "year": 1992,
    "director": "David Lynch",
    "genre": "Horror",
    "artworkUrl": "/posters/cd884eb8e7422e78.webp"
  },
  {
    "title": "Videodrome",
    "year": 1983,
    "director": "David Cronenberg",
    "genre": "Horror",
    "artworkUrl": "/posters/754bddc6197a7199.webp"
  },
  {
    "title": "The Fly",
    "year": 1986,
    "director": "David Cronenberg",
    "genre": "Horror",
    "artworkUrl": "/posters/2f06c3caa6d3abb7.webp"
  },
  {
    "title": "A History of Violence",
    "year": 2005,
    "director": "David Cronenberg",
    "genre": "Crime",
    "artworkUrl": "/posters/426e63f20107911b.webp"
  },
  {
    "title": "Crash",
    "year": 1996,
    "director": "David Cronenberg",
    "genre": "Drama",
    "artworkUrl": "/posters/9402aa9776d45dc1.webp"
  },
  {
    "title": "Irreversible",
    "year": 2002,
    "director": "Gaspar Noe",
    "genre": "Thriller",
    "artworkUrl": "/posters/e730b5e1f8c30670.webp"
  },
  {
    "title": "Tomboy",
    "year": 2011,
    "director": "Celine Sciamma",
    "genre": "Drama",
    "artworkUrl": "/posters/d9328ee2a6e3a838.webp"
  },
  {
    "title": "Boogie Nights",
    "year": 1997,
    "director": "Paul Thomas Anderson",
    "genre": "Drama",
    "artworkUrl": "/posters/87e760e39ac3ed49.webp"
  },
  {
    "title": "Licorice Pizza",
    "year": 2021,
    "director": "Paul Thomas Anderson",
    "genre": "Romance"
  },
  {
    "title": "Synecdoche, New York",
    "year": 2008,
    "director": "Charlie Kaufman",
    "genre": "Drama",
    "artworkUrl": "/posters/34d75f4f8e667d7b.webp"
  },
  {
    "title": "I'm Thinking of Ending Things",
    "year": 2020,
    "director": "Charlie Kaufman",
    "genre": "Drama"
  },
  {
    "title": "Nashville",
    "year": 1975,
    "director": "Robert Altman",
    "genre": "Drama",
    "artworkUrl": "/posters/f4b617b0b0839491.webp"
  },
  {
    "title": "The Player",
    "year": 1992,
    "director": "Robert Altman",
    "genre": "Comedy",
    "artworkUrl": "/posters/52d43c545587fe9c.webp"
  },
  {
    "title": "2046",
    "year": 2004,
    "director": "Wong Kar-wai",
    "genre": "Romance",
    "artworkUrl": "/posters/ef6edcea34abc2d3.webp"
  },
  {
    "title": "Ashes of Time",
    "year": 1994,
    "director": "Wong Kar-wai",
    "genre": "Action",
    "artworkUrl": "/posters/a19918cbb8c0a16a.webp"
  },
  {
    "title": "Jeanne Dielman, 23 Quai du Commerce, 1080 Bruxelles",
    "year": 1975,
    "director": "Chantal Akerman",
    "genre": "Drama",
    "artworkUrl": "/posters/aa001a577059436d.webp"
  },
  {
    "title": "Cleo from 5 to 7",
    "year": 1962,
    "director": "Agnes Varda",
    "genre": "Drama",
    "artworkUrl": "/posters/e74e9e9bc9301049.webp"
  },
  {
    "title": "The Gleaners and I",
    "year": 2000,
    "director": "Agnes Varda",
    "genre": "Documentary"
  },
  {
    "title": "Beau Travail",
    "year": 1999,
    "director": "Claire Denis",
    "genre": "Drama"
  },
  {
    "title": "High Life",
    "year": 2018,
    "director": "Claire Denis",
    "genre": "Sci-Fi"
  },
  {
    "title": "Uncle Boonmee Who Can Recall His Past Lives",
    "year": 2010,
    "director": "Apichatpong Weerasethakul",
    "genre": "Fantasy",
    "artworkUrl": "/posters/336bea8619e1b37e.webp"
  },
  {
    "title": "Diary of a Country Priest",
    "year": 1951,
    "director": "Robert Bresson",
    "genre": "Drama",
    "artworkUrl": "/posters/f76ce11aca4d0568.webp"
  },
  {
    "title": "Pickpocket",
    "year": 1959,
    "director": "Robert Bresson",
    "genre": "Drama",
    "artworkUrl": "/posters/2bf5f45460cb5f23.webp"
  },
  {
    "title": "Satantango",
    "year": 1994,
    "director": "Bela Tarr",
    "genre": "Drama",
    "artworkUrl": "/posters/674f8350e8a2e23a.webp"
  },
  {
    "title": "Werckmeister Harmonies",
    "year": 2000,
    "director": "Bela Tarr",
    "genre": "Drama",
    "artworkUrl": "/posters/254407c994c23371.webp"
  },
  {
    "title": "Blow-Up",
    "year": 1966,
    "director": "Michelangelo Antonioni",
    "genre": "Drama",
    "artworkUrl": "/posters/6313d0bc93f6dc4c.webp"
  },
  {
    "title": "The Passenger",
    "year": 1975,
    "director": "Michelangelo Antonioni",
    "genre": "Drama",
    "artworkUrl": "/posters/80eaba879fbcff50.webp"
  },
  {
    "title": "Weekend",
    "year": 1967,
    "director": "Jean-Luc Godard",
    "genre": "Comedy",
    "artworkUrl": "/posters/01c8b92aa845b0aa.webp"
  },
  {
    "title": "Mamma Roma",
    "year": 1962,
    "director": "Pier Paolo Pasolini",
    "genre": "Drama",
    "artworkUrl": "/posters/b1ce0788df3276f4.webp"
  },
  {
    "title": "The Hunger Games",
    "year": 2012,
    "director": "Gary Ross",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/5a981f9b491a09aa.webp"
  },
  {
    "title": "Jurassic World",
    "year": 2015,
    "director": "Colin Trevorrow",
    "genre": "Action",
    "artworkUrl": "/posters/c86bec9fe9efbefa.webp"
  },
  {
    "title": "The Hobbit: An Unexpected Journey",
    "year": 2012,
    "director": "Peter Jackson",
    "genre": "Adventure",
    "artworkUrl": "/posters/f42a907e2fddc84a.webp"
  },
  {
    "title": "Suicide Squad",
    "year": 2016,
    "director": "David Ayer",
    "genre": "Action",
    "artworkUrl": "/posters/38b45440d172fc7a.webp"
  },
  {
    "title": "The Martian",
    "year": 2015,
    "director": "Ridley Scott",
    "genre": "Drama",
    "artworkUrl": "/posters/79a3d801784809ad.webp"
  },
  {
    "title": "Pirates of the Caribbean: The Curse of the Black Pearl",
    "year": 2003,
    "director": "Gore Verbinski",
    "genre": "Adventure",
    "artworkUrl": "/posters/b8cc656175c9c4c7.webp"
  },
  {
    "title": "Batman v Superman: Dawn of Justice",
    "year": 2016,
    "director": "Zack Snyder",
    "genre": "Action",
    "artworkUrl": "/posters/6c39dade81d4d13d.webp"
  },
  {
    "title": "Star Wars",
    "year": 1977,
    "director": "George Lucas",
    "genre": "Adventure",
    "artworkUrl": "/posters/c0326a16efad51a8.webp"
  },
  {
    "title": "The Amazing Spider-Man",
    "year": 2012,
    "director": "Marc Webb",
    "genre": "Action",
    "artworkUrl": "/posters/1e9e145f31d1c100.webp"
  },
  {
    "title": "The Hunger Games: Catching Fire",
    "year": 2013,
    "director": "Francis Lawrence",
    "genre": "Adventure",
    "artworkUrl": "/posters/b02ced4664d89ff3.webp"
  },
  {
    "title": "Despicable Me",
    "year": 2010,
    "director": "Pierre Coffin",
    "genre": "Animation",
    "artworkUrl": "/posters/6f98f1bb1d183e1f.webp"
  },
  {
    "title": "Shutter Island",
    "year": 2010,
    "director": "Martin Scorsese",
    "genre": "Drama",
    "artworkUrl": "/posters/e34bbc40e88f0cc3.webp"
  },
  {
    "title": "The Hangover",
    "year": 2009,
    "director": "Todd Phillips",
    "genre": "Comedy",
    "artworkUrl": "/posters/3aa32300c785d5b2.webp"
  },
  {
    "title": "Big Hero 6",
    "year": 2014,
    "director": "Chris Williams",
    "genre": "Adventure",
    "artworkUrl": "/posters/39593ae42f438b63.webp"
  },
  {
    "title": "X-Men: Days of Future Past",
    "year": 2014,
    "director": "Bryan Singer",
    "genre": "Action",
    "artworkUrl": "/posters/77949d2966e0fe25.webp"
  },
  {
    "title": "Monsters, Inc.",
    "year": 2001,
    "director": "Pete Docter",
    "genre": "Animation",
    "artworkUrl": "/posters/40b592c4cc78f00a.webp"
  },
  {
    "title": "Kingsman: The Secret Service",
    "year": 2015,
    "director": "Matthew Vaughn",
    "genre": "Crime",
    "artworkUrl": "/posters/ee103a87102c64c9.webp"
  },
  {
    "title": "Lucy",
    "year": 2014,
    "director": "Luc Besson",
    "genre": "Action",
    "artworkUrl": "/posters/facfb6e1e3109899.webp"
  },
  {
    "title": "Harry Potter and the Chamber of Secrets",
    "year": 2002,
    "director": "Chris Columbus",
    "genre": "Adventure",
    "artworkUrl": "/posters/fe48baee7465cb7d.webp"
  },
  {
    "title": "Life of Pi",
    "year": 2012,
    "director": "Ang Lee",
    "genre": "Adventure",
    "artworkUrl": "/posters/32ca50d4e8069437.webp"
  },
  {
    "title": "The Imitation Game",
    "year": 2014,
    "director": "Morten Tyldum",
    "genre": "History",
    "artworkUrl": "/posters/b4e49a04b509f0c0.webp"
  },
  {
    "title": "Sherlock Holmes",
    "year": 2009,
    "director": "Guy Ritchie",
    "genre": "Action",
    "artworkUrl": "/posters/19c8a450c4cbf9fc.webp"
  },
  {
    "title": "Gravity",
    "year": 2013,
    "director": "Alfonso Cuarón",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/daf61ad1bc846114.webp"
  },
  {
    "title": "The Hunger Games: Mockingjay - Part 1",
    "year": 2014,
    "director": "Francis Lawrence",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/da84ba53650a5d9b.webp"
  },
  {
    "title": "Harry Potter and the Goblet of Fire",
    "year": 2005,
    "director": "Mike Newell",
    "genre": "Adventure",
    "artworkUrl": "/posters/68cd0ead6c29a979.webp"
  },
  {
    "title": "Harry Potter and the Deathly Hallows: Part 1",
    "year": 2010,
    "director": "David Yates",
    "genre": "Adventure",
    "artworkUrl": "/posters/dd4e0b9ce0edeff8.webp"
  },
  {
    "title": "World War Z",
    "year": 2013,
    "director": "Marc Forster",
    "genre": "Action",
    "artworkUrl": "/posters/8301e12f22b4f674.webp"
  },
  {
    "title": "Now You See Me",
    "year": 2013,
    "director": "Louis Leterrier",
    "genre": "Thriller",
    "artworkUrl": "/posters/f615ce35d82d7e37.webp"
  },
  {
    "title": "Harry Potter and the Order of the Phoenix",
    "year": 2007,
    "director": "David Yates",
    "genre": "Adventure",
    "artworkUrl": "/posters/4a45a8f233b4896b.webp"
  },
  {
    "title": "Fantastic Beasts and Where to Find Them",
    "year": 2016,
    "director": "David Yates",
    "genre": "Adventure",
    "artworkUrl": "/posters/ec64c63264a8d729.webp"
  },
  {
    "title": "The Maze Runner",
    "year": 2014,
    "director": "Wes Ball",
    "genre": "Action",
    "artworkUrl": "/posters/9dfd3c1baa7e7146.webp"
  },
  {
    "title": "Beauty and the Beast",
    "year": 2017,
    "director": "Bill Condon",
    "genre": "Family",
    "artworkUrl": "/posters/32b2e15dc5eff11c.webp"
  },
  {
    "title": "Harry Potter and the Half-Blood Prince",
    "year": 2009,
    "director": "David Yates",
    "genre": "Adventure",
    "artworkUrl": "/posters/6107d67e526cec8b.webp"
  },
  {
    "title": "Pirates of the Caribbean: Dead Man's Chest",
    "year": 2006,
    "director": "Gore Verbinski",
    "genre": "Adventure",
    "artworkUrl": "/posters/828e6e464e17979f.webp"
  },
  {
    "title": "Fast & Furious 6",
    "year": 2013,
    "director": "Justin Lin",
    "genre": "Action",
    "artworkUrl": "/posters/09997c3848358d57.webp"
  },
  {
    "title": "X-Men: First Class",
    "year": 2011,
    "director": "Matthew Vaughn",
    "genre": "Action",
    "artworkUrl": "/posters/33c2b09697e1a296.webp"
  },
  {
    "title": "Prometheus",
    "year": 2012,
    "director": "Ridley Scott",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/df6f2e1f20d6e5fd.webp"
  },
  {
    "title": "300",
    "year": 2006,
    "director": "Zack Snyder",
    "genre": "Action",
    "artworkUrl": "/posters/e2d63eb439b97ea7.webp"
  },
  {
    "title": "Pirates of the Caribbean: On Stranger Tides",
    "year": 2011,
    "director": "Rob Marshall",
    "genre": "Adventure",
    "artworkUrl": "/posters/d69950aa6b5d02eb.webp"
  },
  {
    "title": "2012",
    "year": 2009,
    "director": "Roland Emmerich",
    "genre": "Action",
    "artworkUrl": "/posters/522becd9c6901be3.webp"
  },
  {
    "title": "Edge of Tomorrow",
    "year": 2014,
    "director": "Doug Liman",
    "genre": "Action",
    "artworkUrl": "/posters/908a5b60b4dc2136.webp"
  },
  {
    "title": "I Am Legend",
    "year": 2007,
    "director": "Francis Lawrence",
    "genre": "Drama",
    "artworkUrl": "/posters/8700ed0deba453b4.webp"
  },
  {
    "title": "Zootopia",
    "year": 2016,
    "director": "Byron Howard",
    "genre": "Animation",
    "artworkUrl": "/posters/ac71526d40e25e31.webp"
  },
  {
    "title": "Pacific Rim",
    "year": 2013,
    "director": "Guillermo del Toro",
    "genre": "Action",
    "artworkUrl": "/posters/674905d705be4504.webp"
  },
  {
    "title": "The Hobbit: The Battle of the Five Armies",
    "year": 2014,
    "director": "Peter Jackson",
    "genre": "Action",
    "artworkUrl": "/posters/31ac1a944a36d30e.webp"
  },
  {
    "title": "Oblivion",
    "year": 2013,
    "director": "Joseph Kosinski",
    "genre": "Action",
    "artworkUrl": "/posters/864037e69c6b83f7.webp"
  },
  {
    "title": "Ex Machina",
    "year": 2015,
    "director": "Alex Garland",
    "genre": "Drama",
    "artworkUrl": "/posters/2643e6985c51afcd.webp"
  },
  {
    "title": "Silver Linings Playbook",
    "year": 2012,
    "director": "David O. Russell",
    "genre": "Drama",
    "artworkUrl": "/posters/0c4100a27155dad5.webp"
  },
  {
    "title": "X-Men: Apocalypse",
    "year": 2016,
    "director": "Bryan Singer",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/a49a82796f11c8e9.webp"
  },
  {
    "title": "Ted",
    "year": 2012,
    "director": "Seth MacFarlane",
    "genre": "Comedy",
    "artworkUrl": "/posters/755c0a7e3bf590de.webp"
  },
  {
    "title": "Divergent",
    "year": 2014,
    "director": "Neil Burger",
    "genre": "Adventure",
    "artworkUrl": "/posters/dd126e2e89eba367.webp"
  },
  {
    "title": "Looper",
    "year": 2012,
    "director": "Rian Johnson",
    "genre": "Action",
    "artworkUrl": "/posters/2b9f35b0102bff63.webp"
  },
  {
    "title": "Alice in Wonderland",
    "year": 2010,
    "director": "Tim Burton",
    "genre": "Family",
    "artworkUrl": "/posters/ded7e0819c10fa2f.webp"
  },
  {
    "title": "Brave",
    "year": 2012,
    "director": "Brenda Chapman",
    "genre": "Animation",
    "artworkUrl": "/posters/16aed24a8ebbf3bc.webp"
  },
  {
    "title": "Kick-Ass",
    "year": 2010,
    "director": "Matthew Vaughn",
    "genre": "Action",
    "artworkUrl": "/posters/f453cfcefa73a2f5.webp"
  },
  {
    "title": "Despicable Me 2",
    "year": 2013,
    "director": "Pierre Coffin",
    "genre": "Animation",
    "artworkUrl": "/posters/4302195008d4d369.webp"
  },
  {
    "title": "Minions",
    "year": 2015,
    "director": "Kyle Balda",
    "genre": "Family",
    "artworkUrl": "/posters/84a7cd0746d69561.webp"
  },
  {
    "title": "The Truman Show",
    "year": 1998,
    "director": "Peter Weir",
    "genre": "Comedy",
    "artworkUrl": "/posters/c794e930c2b153e9.webp"
  },
  {
    "title": "Wreck-It Ralph",
    "year": 2012,
    "director": "Rich Moore",
    "genre": "Family",
    "artworkUrl": "/posters/c0b5179da3a8061a.webp"
  },
  {
    "title": "The Hobbit: The Desolation of Smaug",
    "year": 2013,
    "director": "Peter Jackson",
    "genre": "Adventure",
    "artworkUrl": "/posters/270a0a22279c6d5f.webp"
  },
  {
    "title": "Pirates of the Caribbean: At World's End",
    "year": 2007,
    "director": "Gore Verbinski",
    "genre": "Adventure",
    "artworkUrl": "/posters/f3bb321de2ff27bd.webp"
  },
  {
    "title": "Maleficent",
    "year": 2014,
    "director": "Robert Stromberg",
    "genre": "Fantasy",
    "artworkUrl": "/posters/8c8c1426cecd9fa9.webp"
  },
  {
    "title": "American Sniper",
    "year": 2014,
    "director": "Clint Eastwood",
    "genre": "War",
    "artworkUrl": "/posters/e993d8dbf42643cf.webp"
  },
  {
    "title": "Star Trek",
    "year": 2009,
    "director": "J.J. Abrams",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/46676de59c2c15a8.webp"
  },
  {
    "title": "V for Vendetta",
    "year": 2006,
    "director": "James McTeigue",
    "genre": "Action",
    "artworkUrl": "/posters/b4660c9528944e2c.webp"
  },
  {
    "title": "Black Swan",
    "year": 2010,
    "director": "Darren Aronofsky",
    "genre": "Drama",
    "artworkUrl": "/posters/cf018686b9118fc7.webp"
  },
  {
    "title": "Spectre",
    "year": 2015,
    "director": "Sam Mendes",
    "genre": "Action",
    "artworkUrl": "/posters/cbd062ff9abe754f.webp"
  },
  {
    "title": "The Silence of the Lambs",
    "year": 1991,
    "director": "Jonathan Demme",
    "genre": "Crime",
    "artworkUrl": "/posters/3f083a9778e65e48.webp"
  },
  {
    "title": "Star Wars: Episode I - The Phantom Menace",
    "year": 1999,
    "director": "George Lucas",
    "genre": "Adventure",
    "artworkUrl": "/posters/ff57497fd9f9d072.webp"
  },
  {
    "title": "Men in Black",
    "year": 1997,
    "director": "Barry Sonnenfeld",
    "genre": "Action",
    "artworkUrl": "/posters/2b935fe2598c095f.webp"
  },
  {
    "title": "Dawn of the Planet of the Apes",
    "year": 2014,
    "director": "Matt Reeves",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/6ac105c750cd59d8.webp"
  },
  {
    "title": "The Prestige",
    "year": 2006,
    "director": "Christopher Nolan",
    "genre": "Drama",
    "artworkUrl": "/posters/5f6ceb58e0e02220.webp"
  },
  {
    "title": "Ratatouille",
    "year": 2007,
    "director": "Jan Pinkava",
    "genre": "Animation",
    "artworkUrl": "/posters/298a1207b9b43438.webp"
  },
  {
    "title": "Star Trek Into Darkness",
    "year": 2013,
    "director": "J.J. Abrams",
    "genre": "Action",
    "artworkUrl": "/posters/557696a078047bdc.webp"
  },
  {
    "title": "Split",
    "year": 2016,
    "director": "M. Night Shyamalan",
    "genre": "Horror",
    "artworkUrl": "/posters/15b8da019ca38e4e.webp"
  },
  {
    "title": "Rise of the Planet of the Apes",
    "year": 2011,
    "director": "Rupert Wyatt",
    "genre": "Thriller",
    "artworkUrl": "/posters/61d21dc779d98176.webp"
  },
  {
    "title": "Taken",
    "year": 2008,
    "director": "Pierre Morel",
    "genre": "Action",
    "artworkUrl": "/posters/908cdf8c3c4f3a6c.webp"
  },
  {
    "title": "The Hateful Eight",
    "year": 2015,
    "director": "Quentin Tarantino",
    "genre": "Crime",
    "artworkUrl": "/posters/f579d74f6520c66a.webp"
  },
  {
    "title": "Finding Dory",
    "year": 2016,
    "director": "Andrew Stanton",
    "genre": "Adventure",
    "artworkUrl": "/posters/f51b08ccf51fe5cb.webp"
  },
  {
    "title": "How to Train Your Dragon",
    "year": 2010,
    "director": "Chris Sanders",
    "genre": "Fantasy",
    "artworkUrl": "/posters/bc0630fabe3e5d47.webp"
  },
  {
    "title": "Leon: The Professional",
    "year": 1994,
    "director": "Luc Besson",
    "genre": "Thriller",
    "artworkUrl": "/posters/1345864d4a230924.webp"
  },
  {
    "title": "The Amazing Spider-Man 2",
    "year": 2014,
    "director": "Marc Webb",
    "genre": "Action",
    "artworkUrl": "/posters/66c76f3b3ae3e6e6.webp"
  },
  {
    "title": "Furious 7",
    "year": 2015,
    "director": "James Wan",
    "genre": "Action",
    "artworkUrl": "/posters/e523dc2268b8f97d.webp"
  },
  {
    "title": "Men in Black 3",
    "year": 2012,
    "director": "Barry Sonnenfeld",
    "genre": "Action",
    "artworkUrl": "/posters/38d514e45cc06e89.webp"
  },
  {
    "title": "Star Wars: Episode III - Revenge of the Sith",
    "year": 2005,
    "director": "George Lucas",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/49ab150c201f253e.webp"
  },
  {
    "title": "The Green Mile",
    "year": 1999,
    "director": "Frank Darabont",
    "genre": "Fantasy",
    "artworkUrl": "/posters/1d3285e8394765ff.webp"
  },
  {
    "title": "21 Jump Street",
    "year": 2012,
    "director": "Phil Lord",
    "genre": "Action",
    "artworkUrl": "/posters/5cf3b4c51efb914e.webp"
  },
  {
    "title": "Passengers",
    "year": 2016,
    "director": "Morten Tyldum",
    "genre": "Adventure",
    "artworkUrl": "/posters/0d47369efbd3eb70.webp"
  },
  {
    "title": "The Hunger Games: Mockingjay - Part 2",
    "year": 2015,
    "director": "Francis Lawrence",
    "genre": "Action",
    "artworkUrl": "/posters/7e623e80616825ca.webp"
  },
  {
    "title": "Transformers",
    "year": 2007,
    "director": "Michael Bay",
    "genre": "Adventure",
    "artworkUrl": "/posters/32e9944ff16cbf9f.webp"
  },
  {
    "title": "The Wolverine",
    "year": 2013,
    "director": "James Mangold",
    "genre": "Action",
    "artworkUrl": "/posters/22e04d7da39c4dac.webp"
  },
  {
    "title": "X-Men Origins: Wolverine",
    "year": 2009,
    "director": "Gavin Hood",
    "genre": "Adventure",
    "artworkUrl": "/posters/12e0b727bd83a01b.webp"
  },
  {
    "title": "Star Wars: Episode II - Attack of the Clones",
    "year": 2002,
    "director": "George Lucas",
    "genre": "Adventure",
    "artworkUrl": "/posters/6745d639d5724286.webp"
  },
  {
    "title": "Kill Bill: Vol. 2",
    "year": 2004,
    "director": "Quentin Tarantino",
    "genre": "Action",
    "artworkUrl": "/posters/bab681f6475980dd.webp"
  },
  {
    "title": "Mission: Impossible - Ghost Protocol",
    "year": 2011,
    "director": "Brad Bird",
    "genre": "Action",
    "artworkUrl": "/posters/6b4665ec7424bdec.webp"
  },
  {
    "title": "Die Hard",
    "year": 1988,
    "director": "John McTiernan",
    "genre": "Action",
    "artworkUrl": "/posters/f2e4a8fc8953a10c.webp"
  },
  {
    "title": "Cars",
    "year": 2006,
    "director": "John Lasseter",
    "genre": "Animation",
    "artworkUrl": "/posters/2c44b8d325c6dfb9.webp"
  },
  {
    "title": "Sherlock Holmes: A Game of Shadows",
    "year": 2011,
    "director": "Guy Ritchie",
    "genre": "Adventure",
    "artworkUrl": "/posters/f6df5116cc8a9d0e.webp"
  },
  {
    "title": "The Fifth Element",
    "year": 1997,
    "director": "Luc Besson",
    "genre": "Adventure",
    "artworkUrl": "/posters/1f21553ad1c416e0.webp"
  },
  {
    "title": "Ice Age",
    "year": 2002,
    "director": "Chris Wedge",
    "genre": "Animation",
    "artworkUrl": "/posters/9ee8da044fabb7ba.webp"
  },
  {
    "title": "Raiders of the Lost Ark",
    "year": 1981,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/453c1f4a147a6b49.webp"
  },
  {
    "title": "Back to the Future Part II",
    "year": 1989,
    "director": "Robert Zemeckis",
    "genre": "Adventure",
    "artworkUrl": "/posters/9499913ebb29503c.webp"
  },
  {
    "title": "Insurgent",
    "year": 2015,
    "director": "Robert Schwentke",
    "genre": "Adventure",
    "artworkUrl": "/posters/fd01ccc8a245ec67.webp"
  },
  {
    "title": "Catch Me If You Can",
    "year": 2002,
    "director": "Steven Spielberg",
    "genre": "Drama",
    "artworkUrl": "/posters/9eebec28e464e116.webp"
  },
  {
    "title": "Toy Story 2",
    "year": 1999,
    "director": "John Lasseter",
    "genre": "Animation",
    "artworkUrl": "/posters/c6c38997d36960db.webp"
  },
  {
    "title": "I, Robot",
    "year": 2004,
    "director": "Alex Proyas",
    "genre": "Action",
    "artworkUrl": "/posters/f26e80ea45120e88.webp"
  },
  {
    "title": "Limitless",
    "year": 2011,
    "director": "Neil Burger",
    "genre": "Thriller",
    "artworkUrl": "/posters/a9b563d3d0f9170c.webp"
  },
  {
    "title": "The Great Gatsby",
    "year": 2013,
    "director": "Baz Luhrmann",
    "genre": "Drama",
    "artworkUrl": "/posters/4d5c88c90b93b54e.webp"
  },
  {
    "title": "The Fault in Our Stars",
    "year": 2014,
    "director": "Josh Boone",
    "genre": "Romance",
    "artworkUrl": "/posters/c0ee616436e1bdf0.webp"
  },
  {
    "title": "Ocean's Eleven",
    "year": 2001,
    "director": "Steven Soderbergh",
    "genre": "Thriller",
    "artworkUrl": "/posters/2e4cf1823264cf34.webp"
  },
  {
    "title": "The Hangover Part II",
    "year": 2011,
    "director": "Todd Phillips",
    "genre": "Comedy",
    "artworkUrl": "/posters/5b8377a00fa535e5.webp"
  },
  {
    "title": "Blade Runner",
    "year": 1982,
    "director": "Ridley Scott",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/b2bb7159af27cd26.webp"
  },
  {
    "title": "The Fate of the Furious",
    "year": 2017,
    "director": "F. Gary Gray",
    "genre": "Action",
    "artworkUrl": "/posters/aa08cb198bfa1099.webp"
  },
  {
    "title": "12 Years a Slave",
    "year": 2013,
    "director": "Steve McQueen",
    "genre": "Drama",
    "artworkUrl": "/posters/3a52e217abfc5607.webp"
  },
  {
    "title": "Charlie and the Chocolate Factory",
    "year": 2005,
    "director": "Tim Burton",
    "genre": "Adventure",
    "artworkUrl": "/posters/7f60c3f79b842f32.webp"
  },
  {
    "title": "Edward Scissorhands",
    "year": 1990,
    "director": "Tim Burton",
    "genre": "Fantasy",
    "artworkUrl": "/posters/b18582fec17c01ed.webp"
  },
  {
    "title": "Twilight",
    "year": 2008,
    "director": "Catherine Hardwicke",
    "genre": "Adventure",
    "artworkUrl": "/posters/009e6b1a75b7c148.webp"
  },
  {
    "title": "Spider-Man 3",
    "year": 2007,
    "director": "Sam Raimi",
    "genre": "Fantasy",
    "artworkUrl": "/posters/c180f5bafc4c2f4a.webp"
  },
  {
    "title": "Terminator Genisys",
    "year": 2015,
    "director": "Alan Taylor",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/850b99a37f1aa1fe.webp"
  },
  {
    "title": "Zombieland",
    "year": 2009,
    "director": "Ruben Fleischer",
    "genre": "Comedy",
    "artworkUrl": "/posters/9b79a968770bc762.webp"
  },
  {
    "title": "The Bourne Identity",
    "year": 2002,
    "director": "Doug Liman",
    "genre": "Action",
    "artworkUrl": "/posters/07046c87cf8b4b16.webp"
  },
  {
    "title": "Monsters University",
    "year": 2013,
    "director": "Dan Scanlon",
    "genre": "Animation",
    "artworkUrl": "/posters/23ea2896754ba226.webp"
  },
  {
    "title": "X-Men: The Last Stand",
    "year": 2006,
    "director": "Brett Ratner",
    "genre": "Adventure",
    "artworkUrl": "/posters/6728ca5caf7fbab0.webp"
  },
  {
    "title": "Oz: The Great and Powerful",
    "year": 2013,
    "director": "Sam Raimi",
    "genre": "Fantasy",
    "artworkUrl": "/posters/8061e39a7edcc558.webp"
  },
  {
    "title": "Donnie Darko",
    "year": 2001,
    "director": "Richard Kelly",
    "genre": "Fantasy",
    "artworkUrl": "/posters/146f309186af067a.webp"
  },
  {
    "title": "The Secret Life of Pets",
    "year": 2016,
    "director": "Chris Renaud",
    "genre": "Animation",
    "artworkUrl": "/posters/de01f31b0dbbbc0d.webp"
  },
  {
    "title": "A Good Day to Die Hard",
    "year": 2013,
    "director": "John Moore",
    "genre": "Action",
    "artworkUrl": "/posters/5507f1258612b81e.webp"
  },
  {
    "title": "In Time",
    "year": 2011,
    "director": "Andrew Niccol",
    "genre": "Action",
    "artworkUrl": "/posters/5e9b80497e05de36.webp"
  },
  {
    "title": "Elysium",
    "year": 2013,
    "director": "Neill Blomkamp",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/30e06a812a3026cd.webp"
  },
  {
    "title": "The Matrix Reloaded",
    "year": 2003,
    "director": "Lilly Wachowski",
    "genre": "Adventure",
    "artworkUrl": "/posters/6c0df08dcc4a5b1c.webp"
  },
  {
    "title": "Aladdin",
    "year": 1992,
    "director": "Ron Clements",
    "genre": "Animation",
    "artworkUrl": "/posters/b567a3b2028d2597.webp"
  },
  {
    "title": "The Fast and the Furious",
    "year": 2001,
    "director": "Rob Cohen",
    "genre": "Action",
    "artworkUrl": "/posters/790a0375177cc9fc.webp"
  },
  {
    "title": "Argo",
    "year": 2012,
    "director": "Ben Affleck",
    "genre": "Drama",
    "artworkUrl": "/posters/a012c481ac7420b2.webp"
  },
  {
    "title": "Moana",
    "year": 2016,
    "director": "Ron Clements",
    "genre": "Adventure",
    "artworkUrl": "/posters/cfa74d2cdc5ab5e1.webp"
  },
  {
    "title": "American Beauty",
    "year": 1999,
    "director": "Sam Mendes",
    "genre": "Drama",
    "artworkUrl": "/posters/66b5c3dd5bfb5aca.webp"
  },
  {
    "title": "Tangled",
    "year": 2010,
    "director": "Byron Howard",
    "genre": "Animation",
    "artworkUrl": "/posters/9e9fe0e6f7454de7.webp"
  },
  {
    "title": "Braveheart",
    "year": 1995,
    "director": "Mel Gibson",
    "genre": "Action",
    "artworkUrl": "/posters/c7f50a450527eafb.webp"
  },
  {
    "title": "The Theory of Everything",
    "year": 2014,
    "director": "James Marsh",
    "genre": "Drama",
    "artworkUrl": "/posters/29f76d4d07ccdc43.webp"
  },
  {
    "title": "The Curious Case of Benjamin Button",
    "year": 2008,
    "director": "David Fincher",
    "genre": "Fantasy",
    "artworkUrl": "/posters/b0303d42dcf6838e.webp"
  },
  {
    "title": "22 Jump Street",
    "year": 2014,
    "director": "Phil Lord",
    "genre": "Crime",
    "artworkUrl": "/posters/33e72ff00473e37d.webp"
  },
  {
    "title": "Now You See Me 2",
    "year": 2016,
    "director": "Jon M. Chu",
    "genre": "Action",
    "artworkUrl": "/posters/94015937667a35b2.webp"
  },
  {
    "title": "Transformers: Dark of the Moon",
    "year": 2011,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/6c0a1eda6e0fadbf.webp"
  },
  {
    "title": "Fifty Shades of Grey",
    "year": 2015,
    "director": "Sam Taylor-Johnson",
    "genre": "Drama",
    "artworkUrl": "/posters/e69ab5f9b49e5d53.webp"
  },
  {
    "title": "The Usual Suspects",
    "year": 1995,
    "director": "Bryan Singer",
    "genre": "Drama",
    "artworkUrl": "/posters/6edcc41a0a9f6347.webp"
  },
  {
    "title": "Independence Day",
    "year": 1996,
    "director": "Roland Emmerich",
    "genre": "Action",
    "artworkUrl": "/posters/124e2e3a824c85fb.webp"
  },
  {
    "title": "Madagascar",
    "year": 2005,
    "director": "Eric Darnell",
    "genre": "Family",
    "artworkUrl": "/posters/ade93f543915fba8.webp"
  },
  {
    "title": "Cast Away",
    "year": 2000,
    "director": "Robert Zemeckis",
    "genre": "Adventure",
    "artworkUrl": "/posters/a18a2f9116eded5e.webp"
  },
  {
    "title": "Hacksaw Ridge",
    "year": 2016,
    "director": "Mel Gibson",
    "genre": "Drama",
    "artworkUrl": "/posters/3df4bcd3d8de024a.webp"
  },
  {
    "title": "Hansel & Gretel: Witch Hunters",
    "year": 2013,
    "director": "Tommy Wirkola",
    "genre": "Fantasy",
    "artworkUrl": "/posters/0a6f9d1515072637.webp"
  },
  {
    "title": "Mission: Impossible - Rogue Nation",
    "year": 2015,
    "director": "Christopher McQuarrie",
    "genre": "Action",
    "artworkUrl": "/posters/c365578d3738d618.webp"
  },
  {
    "title": "Godzilla",
    "year": 2014,
    "director": "Gareth Edwards",
    "genre": "Action",
    "artworkUrl": "/posters/f92de8e0cdf6d921.webp"
  },
  {
    "title": "Kung Fu Panda",
    "year": 2008,
    "director": "Mark Osborne",
    "genre": "Adventure",
    "artworkUrl": "/posters/ad54ea75501dd377.webp"
  },
  {
    "title": "The Sixth Sense",
    "year": 1999,
    "director": "M. Night Shyamalan",
    "genre": "Mystery",
    "artworkUrl": "/posters/f0c5330d11fa9cbb.webp"
  },
  {
    "title": "Indiana Jones and the Last Crusade",
    "year": 1989,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/1debed76c8f720a5.webp"
  },
  {
    "title": "Miss Peregrine's Home for Peculiar Children",
    "year": 2016,
    "director": "Tim Burton",
    "genre": "Drama",
    "artworkUrl": "/posters/7d347a0dfa7c7548.webp"
  },
  {
    "title": "The Devil Wears Prada",
    "year": 2006,
    "director": "David Frankel",
    "genre": "Comedy",
    "artworkUrl": "/posters/533e560e68eacaff.webp"
  },
  {
    "title": "Transformers: Revenge of the Fallen",
    "year": 2009,
    "director": "Michael Bay",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/66c26fac6c848fe2.webp"
  },
  {
    "title": "Men in Black II",
    "year": 2002,
    "director": "Barry Sonnenfeld",
    "genre": "Action",
    "artworkUrl": "/posters/29f2921a8ab12899.webp"
  },
  {
    "title": "Snow White and the Huntsman",
    "year": 2012,
    "director": "Rupert Sanders",
    "genre": "Adventure",
    "artworkUrl": "/posters/46cdbf69a5ea24c0.webp"
  },
  {
    "title": "Prisoners",
    "year": 2013,
    "director": "Denis Villeneuve",
    "genre": "Drama",
    "artworkUrl": "/posters/3eda9a1812d69641.webp"
  },
  {
    "title": "Gran Torino",
    "year": 2008,
    "director": "Clint Eastwood",
    "genre": "Drama",
    "artworkUrl": "/posters/35b5feb91c0ba9b8.webp"
  },
  {
    "title": "The Notebook",
    "year": 2004,
    "director": "Nick Cassavetes",
    "genre": "Romance",
    "artworkUrl": "/posters/7e3e885a0df18696.webp"
  },
  {
    "title": "How to Train Your Dragon 2",
    "year": 2014,
    "director": "Dean DeBlois",
    "genre": "Fantasy",
    "artworkUrl": "/posters/faecd6d24f37d74f.webp"
  },
  {
    "title": "Kong: Skull Island",
    "year": 2017,
    "director": "Jordan Vogt-Roberts",
    "genre": "Action",
    "artworkUrl": "/posters/db9d3f1eb9d93a45.webp"
  },
  {
    "title": "The Matrix Revolutions",
    "year": 2003,
    "director": "Lilly Wachowski",
    "genre": "Adventure",
    "artworkUrl": "/posters/9565e0bd7acd1741.webp"
  },
  {
    "title": "Maze Runner: The Scorch Trials",
    "year": 2015,
    "director": "Wes Ball",
    "genre": "Action",
    "artworkUrl": "/posters/a46163c9a0d98fc2.webp"
  },
  {
    "title": "Transformers: Age of Extinction",
    "year": 2014,
    "director": "Michael Bay",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/e29be2f585ed1937.webp"
  },
  {
    "title": "The Lego Movie",
    "year": 2014,
    "director": "Phil Lord",
    "genre": "Adventure",
    "artworkUrl": "/posters/73a662ce2fab9857.webp"
  },
  {
    "title": "Chappie",
    "year": 2015,
    "director": "Neill Blomkamp",
    "genre": "Crime",
    "artworkUrl": "/posters/090273ed0c5bf859.webp"
  },
  {
    "title": "Bruce Almighty",
    "year": 2003,
    "director": "Tom Shadyac",
    "genre": "Fantasy",
    "artworkUrl": "/posters/6778b5c2695917b4.webp"
  },
  {
    "title": "American History X",
    "year": 1998,
    "director": "Tony Kaye",
    "genre": "Drama",
    "artworkUrl": "/posters/1f7841e9503b3625.webp"
  },
  {
    "title": "A Beautiful Mind",
    "year": 2001,
    "director": "Ron Howard",
    "genre": "Drama",
    "artworkUrl": "/posters/73e8bb2b4b577424.webp"
  },
  {
    "title": "Shrek 2",
    "year": 2004,
    "director": "Andrew Adamson",
    "genre": "Adventure",
    "artworkUrl": "/posters/c9148dea8da28ca7.webp"
  },
  {
    "title": "The Perks of Being a Wallflower",
    "year": 2012,
    "director": "Stephen Chbosky",
    "genre": "Drama",
    "artworkUrl": "/posters/6b492b457524a020.webp"
  },
  {
    "title": "We're the Millers",
    "year": 2013,
    "director": "Rawson Marshall Thurber",
    "genre": "Comedy",
    "artworkUrl": "/posters/3f33a77ee6bab13e.webp"
  },
  {
    "title": "Hancock",
    "year": 2008,
    "director": "Peter Berg",
    "genre": "Fantasy",
    "artworkUrl": "/posters/bd8d525277b94888.webp"
  },
  {
    "title": "Mr. & Mrs. Smith",
    "year": 2005,
    "director": "Doug Liman",
    "genre": "Action",
    "artworkUrl": "/posters/963404cd7388718c.webp"
  },
  {
    "title": "Jack Reacher",
    "year": 2012,
    "director": "Christopher McQuarrie",
    "genre": "Crime",
    "artworkUrl": "/posters/317b5853574c7435.webp"
  },
  {
    "title": "G.I. Joe: Retaliation",
    "year": 2013,
    "director": "Jon M. Chu",
    "genre": "Adventure",
    "artworkUrl": "/posters/2a48239e2edce314.webp"
  },
  {
    "title": "Fantastic Four",
    "year": 2005,
    "director": "Tim Story",
    "genre": "Action",
    "artworkUrl": "/posters/9ae6c7cde1faa175.webp"
  },
  {
    "title": "Ice Age: The Meltdown",
    "year": 2006,
    "director": "Carlos Saldanha",
    "genre": "Animation",
    "artworkUrl": "/posters/fe93ef5f300f5eb9.webp"
  },
  {
    "title": "Cloud Atlas",
    "year": 2012,
    "director": "Tom Tykwer",
    "genre": "Drama",
    "artworkUrl": "/posters/ec6591bfc84425e1.webp"
  },
  {
    "title": "Beauty and the Beast",
    "year": 1991,
    "director": "Gary Trousdale",
    "genre": "Romance",
    "artworkUrl": "/posters/c0e6ace39a3c257e.webp"
  },
  {
    "title": "Scarface",
    "year": 1983,
    "director": "Brian De Palma",
    "genre": "Action",
    "artworkUrl": "/posters/531adcdd96f6193e.webp"
  },
  {
    "title": "San Andreas",
    "year": 2015,
    "director": "Brad Peyton",
    "genre": "Action",
    "artworkUrl": "/posters/438977ca5dfaef4f.webp"
  },
  {
    "title": "Quantum of Solace",
    "year": 2008,
    "director": "Marc Forster",
    "genre": "Adventure",
    "artworkUrl": "/posters/000df4a4e177c4db.webp"
  },
  {
    "title": "Olympus Has Fallen",
    "year": 2013,
    "director": "Antoine Fuqua",
    "genre": "Action",
    "artworkUrl": "/posters/306544b13995ae28.webp"
  },
  {
    "title": "One Flew Over the Cuckoo's Nest",
    "year": 1975,
    "director": "Miloš Forman",
    "genre": "Drama",
    "artworkUrl": "/posters/01c00aa71c589f67.webp"
  },
  {
    "title": "The Big Lebowski",
    "year": 1998,
    "director": "Joel Coen",
    "genre": "Comedy",
    "artworkUrl": "/posters/46316709207406e8.webp"
  },
  {
    "title": "The Equalizer",
    "year": 2014,
    "director": "Antoine Fuqua",
    "genre": "Thriller",
    "artworkUrl": "/posters/e2c24872f1053206.webp"
  },
  {
    "title": "(500) Days of Summer",
    "year": 2009,
    "director": "Marc Webb",
    "genre": "Comedy",
    "artworkUrl": "/posters/da685f32728d6789.webp"
  },
  {
    "title": "The Hangover Part III",
    "year": 2013,
    "director": "Todd Phillips",
    "genre": "Comedy",
    "artworkUrl": "/posters/7560ba1ee39de5b1.webp"
  },
  {
    "title": "Back to the Future Part III",
    "year": 1990,
    "director": "Robert Zemeckis",
    "genre": "Adventure",
    "artworkUrl": "/posters/c5db6fad2d8da2f8.webp"
  },
  {
    "title": "The Expendables",
    "year": 2010,
    "director": "Sylvester Stallone",
    "genre": "Thriller",
    "artworkUrl": "/posters/b3d4583ac1cfbb48.webp"
  },
  {
    "title": "The Jungle Book",
    "year": 2016,
    "director": "Jon Favreau",
    "genre": "Family",
    "artworkUrl": "/posters/c902a17e6aba3417.webp"
  },
  {
    "title": "Dallas Buyers Club",
    "year": 2013,
    "director": "Jean-Marc Vallée",
    "genre": "Drama",
    "artworkUrl": "/posters/88df662ea680f3b8.webp"
  },
  {
    "title": "Snatch",
    "year": 2000,
    "director": "Guy Ritchie",
    "genre": "Thriller",
    "artworkUrl": "/posters/468e3b17e7a1c33b.webp"
  },
  {
    "title": "Night at the Museum",
    "year": 2006,
    "director": "Shawn Levy",
    "genre": "Action",
    "artworkUrl": "/posters/d9097a7e0d679d5b.webp"
  },
  {
    "title": "The Expendables 2",
    "year": 2012,
    "director": "Simon West",
    "genre": "Action",
    "artworkUrl": "/posters/9bd68ec9cae6c029.webp"
  },
  {
    "title": "The Bourne Ultimatum",
    "year": 2007,
    "director": "Paul Greengrass",
    "genre": "Action",
    "artworkUrl": "/posters/061eb61d9c851f64.webp"
  },
  {
    "title": "John Wick: Chapter 2",
    "year": 2017,
    "director": "Chad Stahelski",
    "genre": "Thriller",
    "artworkUrl": "/posters/fad6aa841dcc13f7.webp"
  },
  {
    "title": "Slumdog Millionaire",
    "year": 2008,
    "director": "Danny Boyle",
    "genre": "Drama",
    "artworkUrl": "/posters/8be3ba405a915786.webp"
  },
  {
    "title": "Snowpiercer",
    "year": 2013,
    "director": "Bong Joon-ho",
    "genre": "Action",
    "artworkUrl": "/posters/58606f83f7961b13.webp"
  },
  {
    "title": "Tomorrowland",
    "year": 2015,
    "director": "Brad Bird",
    "genre": "Adventure",
    "artworkUrl": "/posters/d02318c364263c1c.webp"
  },
  {
    "title": "TRON: Legacy",
    "year": 2010,
    "director": "Joseph Kosinski",
    "genre": "Adventure",
    "artworkUrl": "/posters/440018c8fa5ab866.webp"
  },
  {
    "title": "Good Will Hunting",
    "year": 1997,
    "director": "Gus Van Sant",
    "genre": "Drama",
    "artworkUrl": "/posters/2ed29660b8356a4e.webp"
  },
  {
    "title": "The Bourne Supremacy",
    "year": 2004,
    "director": "Paul Greengrass",
    "genre": "Action",
    "artworkUrl": "/posters/0575c230604f177e.webp"
  },
  {
    "title": "American Hustle",
    "year": 2013,
    "director": "David O. Russell",
    "genre": "Drama",
    "artworkUrl": "/posters/a16a5b1f6b11e978.webp"
  },
  {
    "title": "RED",
    "year": 2010,
    "director": "Robert Schwentke",
    "genre": "Action",
    "artworkUrl": "/posters/ab6f9b4838debd26.webp"
  },
  {
    "title": "Indiana Jones and the Temple of Doom",
    "year": 1984,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/abacad0361b94b31.webp"
  },
  {
    "title": "Troy",
    "year": 2004,
    "director": "Wolfgang Petersen",
    "genre": "Adventure",
    "artworkUrl": "/posters/0974bb9e1b635973.webp"
  },
  {
    "title": "Room",
    "year": 2015,
    "director": "Lenny Abrahamson",
    "genre": "Drama",
    "artworkUrl": "/posters/d89c306741dd98fa.webp"
  },
  {
    "title": "The King's Speech",
    "year": 2010,
    "director": "Tom Hooper",
    "genre": "Drama",
    "artworkUrl": "/posters/ed919d5dd76dfad5.webp"
  },
  {
    "title": "Jupiter Ascending",
    "year": 2015,
    "director": "Lilly Wachowski",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/e027b6584fc4a6c5.webp"
  },
  {
    "title": "Pirates of the Caribbean: Dead Men Tell No Tales",
    "year": 2017,
    "director": "Joachim Rønning",
    "genre": "Adventure",
    "artworkUrl": "/posters/6a1ceded26235ce1.webp"
  },
  {
    "title": "The Mummy",
    "year": 1999,
    "director": "Stephen Sommers",
    "genre": "Adventure",
    "artworkUrl": "/posters/c1bb4efee8ee88c4.webp"
  },
  {
    "title": "Dead Poets Society",
    "year": 1989,
    "director": "Peter Weir",
    "genre": "Drama",
    "artworkUrl": "/posters/e8055c0e0d398422.webp"
  },
  {
    "title": "Taken 2",
    "year": 2012,
    "director": "Olivier Megaton",
    "genre": "Action",
    "artworkUrl": "/posters/f3e30039601f1911.webp"
  },
  {
    "title": "Assassin's Creed",
    "year": 2016,
    "director": "Justin Kurzel",
    "genre": "Action",
    "artworkUrl": "/posters/a1ad324fbac69cb2.webp"
  },
  {
    "title": "The Da Vinci Code",
    "year": 2006,
    "director": "Ron Howard",
    "genre": "Thriller",
    "artworkUrl": "/posters/05641ab69d4fef60.webp"
  },
  {
    "title": "Neighbors",
    "year": 2014,
    "director": "Nicholas Stoller",
    "genre": "Comedy",
    "artworkUrl": "/posters/6f6c00509f13375d.webp"
  },
  {
    "title": "Sin City",
    "year": 2005,
    "director": "Robert Rodriguez",
    "genre": "Action",
    "artworkUrl": "/posters/6e6f87ab8e1392ca.webp"
  },
  {
    "title": "Source Code",
    "year": 2011,
    "director": "Duncan Jones",
    "genre": "Thriller",
    "artworkUrl": "/posters/6370272fd32cd1cb.webp"
  },
  {
    "title": "Spotlight",
    "year": 2015,
    "director": "Tom McCarthy",
    "genre": "Drama",
    "artworkUrl": "/posters/59b192de78bc205a.webp"
  },
  {
    "title": "Real Steel",
    "year": 2011,
    "director": "Shawn Levy",
    "genre": "Action",
    "artworkUrl": "/posters/4adca38d81f1ff85.webp"
  },
  {
    "title": "Trainspotting",
    "year": 1996,
    "director": "Danny Boyle",
    "genre": "Drama",
    "artworkUrl": "/posters/6ef28a22576a53f7.webp"
  },
  {
    "title": "Ice Age: Continental Drift",
    "year": 2012,
    "director": "Steve Martino",
    "genre": "Animation",
    "artworkUrl": "/posters/ee2a8192de210294.webp"
  },
  {
    "title": "The Chronicles of Narnia: The Lion, the Witch and the Wardrobe",
    "year": 2005,
    "director": "Andrew Adamson",
    "genre": "Adventure",
    "artworkUrl": "/posters/bfbd30b11a24887c.webp"
  },
  {
    "title": "Warm Bodies",
    "year": 2013,
    "director": "Jonathan Levine",
    "genre": "Horror",
    "artworkUrl": "/posters/e371aa1054cec2a5.webp"
  },
  {
    "title": "The Bourne Legacy",
    "year": 2012,
    "director": "Tony Gilroy",
    "genre": "Action",
    "artworkUrl": "/posters/01aa6eefb361cb05.webp"
  },
  {
    "title": "The Big Short",
    "year": 2015,
    "director": "Adam McKay",
    "genre": "Comedy",
    "artworkUrl": "/posters/02329cffe7a0a5be.webp"
  },
  {
    "title": "Teenage Mutant Ninja Turtles",
    "year": 2014,
    "director": "Jonathan Liebesman",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/8b52e9163c152169.webp"
  },
  {
    "title": "Alien: Covenant",
    "year": 2017,
    "director": "Ridley Scott",
    "genre": "Horror",
    "artworkUrl": "/posters/445813abb4f2bd47.webp"
  },
  {
    "title": "Me Before You",
    "year": 2016,
    "director": "Thea Sharrock",
    "genre": "Drama",
    "artworkUrl": "/posters/ad62406ec747e4b3.webp"
  },
  {
    "title": "127 Hours",
    "year": 2010,
    "director": "Danny Boyle",
    "genre": "Adventure",
    "artworkUrl": "/posters/b07cd02fc303f766.webp"
  },
  {
    "title": "Minority Report",
    "year": 2002,
    "director": "Steven Spielberg",
    "genre": "Action",
    "artworkUrl": "/posters/1c6c918511dcdb1e.webp"
  },
  {
    "title": "Fantastic 4: Rise of the Silver Surfer",
    "year": 2007,
    "director": "Tim Story",
    "genre": "Adventure",
    "artworkUrl": "/posters/e9492a3d7534aa8a.webp"
  },
  {
    "title": "The Twilight Saga: Breaking Dawn - Part 2",
    "year": 2012,
    "director": "Bill Condon",
    "genre": "Adventure",
    "artworkUrl": "/posters/0c0fcfa57db63355.webp"
  },
  {
    "title": "Star Trek Beyond",
    "year": 2016,
    "director": "Justin Lin",
    "genre": "Action",
    "artworkUrl": "/posters/964141abf8d30e47.webp"
  },
  {
    "title": "Jack the Giant Slayer",
    "year": 2013,
    "director": "Bryan Singer",
    "genre": "Action",
    "artworkUrl": "/posters/80ae25da74312818.webp"
  },
  {
    "title": "Bridge of Spies",
    "year": 2015,
    "director": "Steven Spielberg",
    "genre": "Thriller",
    "artworkUrl": "/posters/7f0dc2fe72bf0104.webp"
  },
  {
    "title": "The Twilight Saga: Breaking Dawn - Part 1",
    "year": 2011,
    "director": "Bill Condon",
    "genre": "Adventure",
    "artworkUrl": "/posters/fe9a84f774181ee7.webp"
  },
  {
    "title": "Hotel Transylvania",
    "year": 2012,
    "director": "Genndy Tartakovsky",
    "genre": "Animation",
    "artworkUrl": "/posters/888b12eaf57861e3.webp"
  },
  {
    "title": "The Pursuit of Happyness",
    "year": 2006,
    "director": "Gabriele Muccino",
    "genre": "Drama",
    "artworkUrl": "/posters/217236aeb8ae8a53.webp"
  },
  {
    "title": "Spy",
    "year": 2015,
    "director": "Paul Feig",
    "genre": "Action",
    "artworkUrl": "/posters/3de18412406fb304.webp"
  },
  {
    "title": "Focus",
    "year": 2015,
    "director": "Glenn Ficarra",
    "genre": "Romance",
    "artworkUrl": "/posters/f82581dc3f317482.webp"
  },
  {
    "title": "Wanted",
    "year": 2008,
    "director": "Timur Bekmambetov",
    "genre": "Action",
    "artworkUrl": "/posters/618eb40cc2e5a544.webp"
  },
  {
    "title": "After Earth",
    "year": 2013,
    "director": "M. Night Shyamalan",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/7bcb5ac6ee40fa41.webp"
  },
  {
    "title": "Pixels",
    "year": 2015,
    "director": "Chris Columbus",
    "genre": "Action",
    "artworkUrl": "/posters/f1b62e274a640f85.webp"
  },
  {
    "title": "Indiana Jones and the Kingdom of the Crystal Skull",
    "year": 2008,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/a1973a47a617dd42.webp"
  },
  {
    "title": "Underworld",
    "year": 2003,
    "director": "Len Wiseman",
    "genre": "Fantasy",
    "artworkUrl": "/posters/780d6476c748f0f1.webp"
  },
  {
    "title": "Green Lantern",
    "year": 2011,
    "director": "Martin Campbell",
    "genre": "Adventure",
    "artworkUrl": "/posters/c3d30146d20f9f16.webp"
  },
  {
    "title": "The Mask",
    "year": 1994,
    "director": "Chuck Russell",
    "genre": "Romance",
    "artworkUrl": "/posters/9665f013a08345c6.webp"
  },
  {
    "title": "Independence Day: Resurgence",
    "year": 2016,
    "director": "Roland Emmerich",
    "genre": "Action",
    "artworkUrl": "/posters/fdfb830535bf5c24.webp"
  },
  {
    "title": "Ghost in the Shell",
    "year": 2017,
    "director": "Rupert Sanders",
    "genre": "Action",
    "artworkUrl": "/posters/0e8086e348a76f30.webp"
  },
  {
    "title": "Armageddon",
    "year": 1998,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/a3c390517e9e25f0.webp"
  },
  {
    "title": "Total Recall",
    "year": 2012,
    "director": "Len Wiseman",
    "genre": "Action",
    "artworkUrl": "/posters/1d973614a89301c5.webp"
  },
  {
    "title": "The Lost World: Jurassic Park",
    "year": 1997,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/31a39fc7655a5174.webp"
  },
  {
    "title": "Requiem for a Dream",
    "year": 2000,
    "director": "Darren Aronofsky",
    "genre": "Crime",
    "artworkUrl": "/posters/87987041a002c487.webp"
  },
  {
    "title": "Ted 2",
    "year": 2015,
    "director": "Seth MacFarlane",
    "genre": "Comedy",
    "artworkUrl": "/posters/4ac4cde4f48b2f75.webp"
  },
  {
    "title": "Crazy, Stupid, Love.",
    "year": 2011,
    "director": "Glenn Ficarra",
    "genre": "Comedy",
    "artworkUrl": "/posters/2c2740200ed918d0.webp"
  },
  {
    "title": "Million Dollar Baby",
    "year": 2004,
    "director": "Clint Eastwood",
    "genre": "Drama",
    "artworkUrl": "/posters/f0f234f0edde06dd.webp"
  },
  {
    "title": "The Twilight Saga: New Moon",
    "year": 2009,
    "director": "Chris Weitz",
    "genre": "Adventure",
    "artworkUrl": "/posters/2ba275898f75bf54.webp"
  },
  {
    "title": "The Purge",
    "year": 2013,
    "director": "James DeMonaco",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/4dbfd2e3f6a95ca4.webp"
  },
  {
    "title": "Terminator Salvation",
    "year": 2009,
    "director": "McG",
    "genre": "Action",
    "artworkUrl": "/posters/59f2b62641e80b0f.webp"
  },
  {
    "title": "Super 8",
    "year": 2011,
    "director": "J.J. Abrams",
    "genre": "Thriller",
    "artworkUrl": "/posters/d021ff9e6ce24bc2.webp"
  },
  {
    "title": "Captain Phillips",
    "year": 2013,
    "director": "Paul Greengrass",
    "genre": "Action",
    "artworkUrl": "/posters/5cd5544cfb0d239c.webp"
  },
  {
    "title": "Fast Five",
    "year": 2011,
    "director": "Justin Lin",
    "genre": "Action",
    "artworkUrl": "/posters/21e0c9a19288f3ba.webp"
  },
  {
    "title": "The Legend of Tarzan",
    "year": 2016,
    "director": "David Yates",
    "genre": "Action",
    "artworkUrl": "/posters/2291854a093c411b.webp"
  },
  {
    "title": "Home Alone",
    "year": 1990,
    "director": "Chris Columbus",
    "genre": "Comedy",
    "artworkUrl": "/posters/73ea9dcf6ea41246.webp"
  },
  {
    "title": "The Girl with the Dragon Tattoo",
    "year": 2011,
    "director": "David Fincher",
    "genre": "Thriller",
    "artworkUrl": "/posters/1ed519735a30951e.webp"
  },
  {
    "title": "Twelve Monkeys",
    "year": 1995,
    "director": "Terry Gilliam",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/fe91a2e1b024f6c5.webp"
  },
  {
    "title": "The Day After Tomorrow",
    "year": 2004,
    "director": "Roland Emmerich",
    "genre": "Action",
    "artworkUrl": "/posters/832a2cfa3e3b51a1.webp"
  },
  {
    "title": "Home Alone 2: Lost in New York",
    "year": 1992,
    "director": "Chris Columbus",
    "genre": "Comedy",
    "artworkUrl": "/posters/a6b2058021ffd138.webp"
  },
  {
    "title": "Flight",
    "year": 2012,
    "director": "Robert Zemeckis",
    "genre": "Drama",
    "artworkUrl": "/posters/bf390ffac1b2aeff.webp"
  },
  {
    "title": "The Croods",
    "year": 2013,
    "director": "Chris Sanders",
    "genre": "Adventure",
    "artworkUrl": "/posters/490537927e47ddb8.webp"
  },
  {
    "title": "Dracula Untold",
    "year": 2014,
    "director": "Gary Shore",
    "genre": "Horror",
    "artworkUrl": "/posters/1baf5aa67bca39fd.webp"
  },
  {
    "title": "300: Rise of an Empire",
    "year": 2014,
    "director": "Noam Murro",
    "genre": "Action",
    "artworkUrl": "/posters/5e17519139878a22.webp"
  },
  {
    "title": "Ghostbusters",
    "year": 1984,
    "director": "Ivan Reitman",
    "genre": "Comedy",
    "artworkUrl": "/posters/01b82c8459af224c.webp"
  },
  {
    "title": "Fast & Furious",
    "year": 2009,
    "director": "Justin Lin",
    "genre": "Action",
    "artworkUrl": "/posters/236c017fd426b9d0.webp"
  },
  {
    "title": "Cinderella",
    "year": 2015,
    "director": "Kenneth Branagh",
    "genre": "Romance",
    "artworkUrl": "/posters/45009b3f378a0140.webp"
  },
  {
    "title": "Jumanji",
    "year": 1995,
    "director": "Joe Johnston",
    "genre": "Adventure",
    "artworkUrl": "/posters/21391e612e72ae3f.webp"
  },
  {
    "title": "Noah",
    "year": 2014,
    "director": "Darren Aronofsky",
    "genre": "Drama",
    "artworkUrl": "/posters/16d96321e2efdc74.webp"
  },
  {
    "title": "Psycho",
    "year": 1960,
    "director": "Alfred Hitchcock",
    "genre": "Drama",
    "artworkUrl": "/posters/e638db3974c0045b.webp"
  },
  {
    "title": "King Kong",
    "year": 2005,
    "director": "Peter Jackson",
    "genre": "Adventure",
    "artworkUrl": "/posters/74a5b7132be34d81.webp"
  },
  {
    "title": "Mean Girls",
    "year": 2004,
    "director": "Mark Waters",
    "genre": "Comedy",
    "artworkUrl": "/posters/905e860e978bfacd.webp"
  },
  {
    "title": "War of the Worlds",
    "year": 2005,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/59f11b81b890e930.webp"
  },
  {
    "title": "This Is the End",
    "year": 2013,
    "director": "Seth Rogen",
    "genre": "Action",
    "artworkUrl": "/posters/b06a401f514736c8.webp"
  },
  {
    "title": "Jason Bourne",
    "year": 2016,
    "director": "Paul Greengrass",
    "genre": "Action",
    "artworkUrl": "/posters/4a2ca9a9504a2109.webp"
  },
  {
    "title": "RoboCop",
    "year": 2014,
    "director": "José Padilha",
    "genre": "Action",
    "artworkUrl": "/posters/c5f9d1756860c6d3.webp"
  },
  {
    "title": "Dark Shadows",
    "year": 2012,
    "director": "Tim Burton",
    "genre": "Comedy",
    "artworkUrl": "/posters/188d89eb777f6b84.webp"
  },
  {
    "title": "The Twilight Saga: Eclipse",
    "year": 2010,
    "director": "David Slade",
    "genre": "Adventure",
    "artworkUrl": "/posters/a5ddd5a54c37cb46.webp"
  },
  {
    "title": "A Bug's Life",
    "year": 1998,
    "director": "John Lasseter",
    "genre": "Adventure",
    "artworkUrl": "/posters/2e810a7b78dd4f65.webp"
  },
  {
    "title": "Prince of Persia: The Sands of Time",
    "year": 2010,
    "director": "Mike Newell",
    "genre": "Adventure",
    "artworkUrl": "/posters/0f625dfc9f2589fd.webp"
  },
  {
    "title": "The Good, the Bad and the Ugly",
    "year": 1966,
    "director": "Sergio Leone",
    "genre": "Western",
    "artworkUrl": "/posters/8302594be2b3ec8c.webp"
  },
  {
    "title": "Sing",
    "year": 2016,
    "director": "Garth Jennings",
    "genre": "Animation",
    "artworkUrl": "/posters/62b99727b1f480a6.webp"
  },
  {
    "title": "The Lone Ranger",
    "year": 2013,
    "director": "Gore Verbinski",
    "genre": "Action",
    "artworkUrl": "/posters/543eb4e335a86470.webp"
  },
  {
    "title": "Groundhog Day",
    "year": 1993,
    "director": "Harold Ramis",
    "genre": "Romance",
    "artworkUrl": "/posters/48693a019c536c42.webp"
  },
  {
    "title": "American Pie",
    "year": 1999,
    "director": "Chris Weitz",
    "genre": "Comedy",
    "artworkUrl": "/posters/50a5e73c25914e12.webp"
  },
  {
    "title": "The Magnificent Seven",
    "year": 2016,
    "director": "Antoine Fuqua",
    "genre": "Adventure",
    "artworkUrl": "/posters/bee41347ca6b4934.webp"
  },
  {
    "title": "Shrek the Third",
    "year": 2007,
    "director": "Chris Miller",
    "genre": "Fantasy",
    "artworkUrl": "/posters/d57c203087d3b249.webp"
  },
  {
    "title": "Ender's Game",
    "year": 2013,
    "director": "Gavin Hood",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/5537708c524162b0.webp"
  },
  {
    "title": "Blood Diamond",
    "year": 2006,
    "director": "Edward Zwick",
    "genre": "Drama",
    "artworkUrl": "/posters/8c1282bc0c956355.webp"
  },
  {
    "title": "Horrible Bosses",
    "year": 2011,
    "director": "Seth Gordon",
    "genre": "Comedy",
    "artworkUrl": "/posters/d9af429609c8c433.webp"
  },
  {
    "title": "Fifty Shades Darker",
    "year": 2017,
    "director": "James Foley",
    "genre": "Drama",
    "artworkUrl": "/posters/4442c29b9cc3c0dd.webp"
  },
  {
    "title": "The Interview",
    "year": 2014,
    "director": "Seth Rogen",
    "genre": "Action",
    "artworkUrl": "/posters/0720aa52ff9702f9.webp"
  },
  {
    "title": "Transcendence",
    "year": 2014,
    "director": "Wally Pfister",
    "genre": "Thriller",
    "artworkUrl": "/posters/4c269b10737bb4f8.webp"
  },
  {
    "title": "The Boss Baby",
    "year": 2017,
    "director": "Tom McGrath",
    "genre": "Animation",
    "artworkUrl": "/posters/df7b5a7476a7a26c.webp"
  },
  {
    "title": "The Simpsons Movie",
    "year": 2007,
    "director": "David Silverman",
    "genre": "Animation",
    "artworkUrl": "/posters/0d4306f75b92db9d.webp"
  },
  {
    "title": "Ice Age: Dawn of the Dinosaurs",
    "year": 2009,
    "director": "Carlos Saldanha",
    "genre": "Animation",
    "artworkUrl": "/posters/b89dcdfa7e2ff61e.webp"
  },
  {
    "title": "Warcraft",
    "year": 2016,
    "director": "Duncan Jones",
    "genre": "Action",
    "artworkUrl": "/posters/7276c2067883b297.webp"
  },
  {
    "title": "Fantastic Four",
    "year": 2015,
    "director": "Josh Trank",
    "genre": "Action",
    "artworkUrl": "/posters/b164a4e8e40f368b.webp"
  },
  {
    "title": "Inferno",
    "year": 2016,
    "director": "Ron Howard",
    "genre": "Thriller",
    "artworkUrl": "/posters/71d0c04944847faa.webp"
  },
  {
    "title": "The Cabin in the Woods",
    "year": 2012,
    "director": "Drew Goddard",
    "genre": "Horror",
    "artworkUrl": "/posters/07ff3b859316e2d9.webp"
  },
  {
    "title": "Juno",
    "year": 2007,
    "director": "Jason Reitman",
    "genre": "Comedy",
    "artworkUrl": "/posters/7d50b4328692c439.webp"
  },
  {
    "title": "Pitch Perfect",
    "year": 2012,
    "director": "Jason Moore",
    "genre": "Comedy",
    "artworkUrl": "/posters/c0930482053fef7d.webp"
  },
  {
    "title": "Rush",
    "year": 2013,
    "director": "Ron Howard",
    "genre": "Drama",
    "artworkUrl": "/posters/643aec2d7bf7c744.webp"
  },
  {
    "title": "Sausage Party",
    "year": 2016,
    "director": "Conrad Vernon",
    "genre": "Adventure",
    "artworkUrl": "/posters/33c26ee979295999.webp"
  },
  {
    "title": "Friends with Benefits",
    "year": 2011,
    "director": "Will Gluck",
    "genre": "Romance",
    "artworkUrl": "/posters/e08782916279321e.webp"
  },
  {
    "title": "The Man from U.N.C.L.E.",
    "year": 2015,
    "director": "Guy Ritchie",
    "genre": "Comedy",
    "artworkUrl": "/posters/6e71ba34485d3d16.webp"
  },
  {
    "title": "Non-Stop",
    "year": 2014,
    "director": "Jaume Collet-Serra",
    "genre": "Action",
    "artworkUrl": "/posters/14e1e0a56aac040a.webp"
  },
  {
    "title": "Cloverfield",
    "year": 2008,
    "director": "Matt Reeves",
    "genre": "Action",
    "artworkUrl": "/posters/6cb1c4ad701bf30b.webp"
  },
  {
    "title": "Easy A",
    "year": 2010,
    "director": "Will Gluck",
    "genre": "Comedy",
    "artworkUrl": "/posters/629be94b5f1fbe01.webp"
  },
  {
    "title": "Clash of the Titans",
    "year": 2010,
    "director": "Louis Leterrier",
    "genre": "Adventure",
    "artworkUrl": "/posters/ad4e35333d2066e7.webp"
  },
  {
    "title": "Hellboy",
    "year": 2004,
    "director": "Guillermo del Toro",
    "genre": "Fantasy",
    "artworkUrl": "/posters/8c109747766cc294.webp"
  },
  {
    "title": "Kick-Ass 2",
    "year": 2013,
    "director": "Jeff Wadlow",
    "genre": "Action",
    "artworkUrl": "/posters/e285f8a63a25676e.webp"
  },
  {
    "title": "Nerve",
    "year": 2016,
    "director": "Henry Joost",
    "genre": "Mystery",
    "artworkUrl": "/posters/82367bb4545da68c.webp"
  },
  {
    "title": "The Mummy Returns",
    "year": 2001,
    "director": "Stephen Sommers",
    "genre": "Adventure",
    "artworkUrl": "/posters/72a0e4a95239ce4d.webp"
  },
  {
    "title": "Saw",
    "year": 2004,
    "director": "James Wan",
    "genre": "Horror",
    "artworkUrl": "/posters/09463fd6d0fd5de6.webp"
  },
  {
    "title": "Hot Fuzz",
    "year": 2007,
    "director": "Edgar Wright",
    "genre": "Crime",
    "artworkUrl": "/posters/c880b0c08514eeb8.webp"
  },
  {
    "title": "Lara Croft: Tomb Raider",
    "year": 2001,
    "director": "Simon West",
    "genre": "Adventure",
    "artworkUrl": "/posters/4900f4dff04af1f1.webp"
  },
  {
    "title": "Taken 3",
    "year": 2014,
    "director": "Olivier Megaton",
    "genre": "Thriller",
    "artworkUrl": "/posters/f3cfacbcda8858b7.webp"
  },
  {
    "title": "Rio",
    "year": 2011,
    "director": "Carlos Saldanha",
    "genre": "Animation",
    "artworkUrl": "/posters/e3422a8d10304e7f.webp"
  },
  {
    "title": "The Book of Eli",
    "year": 2010,
    "director": "Albert Hughes",
    "genre": "Action",
    "artworkUrl": "/posters/7dd49b1d51a384da.webp"
  },
  {
    "title": "Ghostbusters",
    "year": 2016,
    "director": "Paul Feig",
    "genre": "Action",
    "artworkUrl": "/posters/352705becfa4b6e1.webp"
  },
  {
    "title": "Hugo",
    "year": 2011,
    "director": "Martin Scorsese",
    "genre": "Adventure",
    "artworkUrl": "/posters/24bb1ed12343466c.webp"
  },
  {
    "title": "The Breakfast Club",
    "year": 1985,
    "director": "John Hughes",
    "genre": "Comedy",
    "artworkUrl": "/posters/60141a3f86d7f614.webp"
  },
  {
    "title": "Angels & Demons",
    "year": 2009,
    "director": "Ron Howard",
    "genre": "Thriller",
    "artworkUrl": "/posters/538a5cf5b0a4c5b4.webp"
  },
  {
    "title": "Hidden Figures",
    "year": 2016,
    "director": "Theodore Melfi",
    "genre": "Drama",
    "artworkUrl": "/posters/1382a695a13fa08b.webp"
  },
  {
    "title": "Terminator 3: Rise of the Machines",
    "year": 2003,
    "director": "Jonathan Mostow",
    "genre": "Action",
    "artworkUrl": "/posters/c2836879e0e25c79.webp"
  },
  {
    "title": "John Carter",
    "year": 2012,
    "director": "Andrew Stanton",
    "genre": "Action",
    "artworkUrl": "/posters/2b39f7bb7d163c5a.webp"
  },
  {
    "title": "Ocean's Twelve",
    "year": 2004,
    "director": "Steven Soderbergh",
    "genre": "Thriller",
    "artworkUrl": "/posters/0fa5310e1db797de.webp"
  },
  {
    "title": "Click",
    "year": 2006,
    "director": "Frank Coraci",
    "genre": "Comedy",
    "artworkUrl": "/posters/f44835e493c427e8.webp"
  },
  {
    "title": "50 First Dates",
    "year": 2004,
    "director": "Peter Segal",
    "genre": "Comedy",
    "artworkUrl": "/posters/ee0980874e024618.webp"
  },
  {
    "title": "Superbad",
    "year": 2007,
    "director": "Greg Mottola",
    "genre": "Comedy",
    "artworkUrl": "/posters/5332dce4aeccabeb.webp"
  },
  {
    "title": "Batman",
    "year": 1989,
    "director": "Tim Burton",
    "genre": "Fantasy",
    "artworkUrl": "/posters/f0e2e446a3c0057d.webp"
  },
  {
    "title": "Battleship",
    "year": 2012,
    "director": "Peter Berg",
    "genre": "Thriller",
    "artworkUrl": "/posters/168e155816a00957.webp"
  },
  {
    "title": "About Time",
    "year": 2013,
    "director": "Richard Curtis",
    "genre": "Comedy",
    "artworkUrl": "/posters/7ab60fef9d138ecd.webp"
  },
  {
    "title": "The Nightmare Before Christmas",
    "year": 1993,
    "director": "Henry Selick",
    "genre": "Fantasy",
    "artworkUrl": "/posters/68c7a9a70c5189b1.webp"
  },
  {
    "title": "Predator",
    "year": 1987,
    "director": "John McTiernan",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/9a6d12e1948da376.webp"
  },
  {
    "title": "American Psycho",
    "year": 2000,
    "director": "Mary Harron",
    "genre": "Thriller",
    "artworkUrl": "/posters/c3206d97d4f3ae26.webp"
  },
  {
    "title": "Salt",
    "year": 2010,
    "director": "Phillip Noyce",
    "genre": "Action",
    "artworkUrl": "/posters/c551b2d957cf5f10.webp"
  },
  {
    "title": "Live Free or Die Hard",
    "year": 2007,
    "director": "Len Wiseman",
    "genre": "Action",
    "artworkUrl": "/posters/284a5e307bc07bee.webp"
  },
  {
    "title": "The Mummy",
    "year": 2017,
    "director": "Alex Kurtzman",
    "genre": "Thriller",
    "artworkUrl": "/posters/2653a89ba93a12a2.webp"
  },
  {
    "title": "The Accountant",
    "year": 2016,
    "director": "Gavin O'Connor",
    "genre": "Crime",
    "artworkUrl": "/posters/9269aa1b0a893793.webp"
  },
  {
    "title": "The Butterfly Effect",
    "year": 2004,
    "director": "Eric Bress",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/b5c4ab688f25b262.webp"
  },
  {
    "title": "Southpaw",
    "year": 2015,
    "director": "Antoine Fuqua",
    "genre": "Action",
    "artworkUrl": "/posters/58ae005489d92d64.webp"
  },
  {
    "title": "Jurassic Park III",
    "year": 2001,
    "director": "Joe Johnston",
    "genre": "Adventure",
    "artworkUrl": "/posters/5d04412e45da40c6.webp"
  },
  {
    "title": "Sully",
    "year": 2016,
    "director": "Clint Eastwood",
    "genre": "Drama",
    "artworkUrl": "/posters/68797eeccb9df63e.webp"
  },
  {
    "title": "Resident Evil",
    "year": 2002,
    "director": "Paul W.S. Anderson",
    "genre": "Horror",
    "artworkUrl": "/posters/dd7b78325a2351e9.webp"
  },
  {
    "title": "The Adventures of Tintin",
    "year": 2011,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/59b417e3af41beae.webp"
  },
  {
    "title": "Die Hard: With a Vengeance",
    "year": 1995,
    "director": "John McTiernan",
    "genre": "Action",
    "artworkUrl": "/posters/15abb69b7ed30f18.webp"
  },
  {
    "title": "Seven Pounds",
    "year": 2008,
    "director": "Gabriele Muccino",
    "genre": "Drama",
    "artworkUrl": "/posters/f72f85d7c16b06b2.webp"
  },
  {
    "title": "Mulan",
    "year": 1998,
    "director": "Tony Bancroft",
    "genre": "Animation",
    "artworkUrl": "/posters/1c3a89d772314d49.webp"
  },
  {
    "title": "Cars 2",
    "year": 2011,
    "director": "John Lasseter",
    "genre": "Animation",
    "artworkUrl": "/posters/ba4a71c80b9058f4.webp"
  },
  {
    "title": "2 Fast 2 Furious",
    "year": 2003,
    "director": "John Singleton",
    "genre": "Action",
    "artworkUrl": "/posters/705bf109905df646.webp"
  },
  {
    "title": "Percy Jackson & the Olympians: The Lightning Thief",
    "year": 2010,
    "director": "Chris Columbus",
    "genre": "Adventure",
    "artworkUrl": "/posters/48e29d9b8771cd4d.webp"
  },
  {
    "title": "The Impossible",
    "year": 2012,
    "director": "Juan Antonio Bayona",
    "genre": "Thriller",
    "artworkUrl": "/posters/58b7fe559d781ace.webp"
  },
  {
    "title": "Riddick",
    "year": 2013,
    "director": "David Twohy",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/35c956d94b4cc718.webp"
  },
  {
    "title": "Big Fish",
    "year": 2003,
    "director": "Tim Burton",
    "genre": "Adventure",
    "artworkUrl": "/posters/13eafeccbd247ca7.webp"
  },
  {
    "title": "Allegiant",
    "year": 2016,
    "director": "Robert Schwentke",
    "genre": "Adventure",
    "artworkUrl": "/posters/e06ea27c778bbc7c.webp"
  },
  {
    "title": "Mission: Impossible III",
    "year": 2006,
    "director": "J.J. Abrams",
    "genre": "Adventure",
    "artworkUrl": "/posters/f467858d93bf6ec8.webp"
  },
  {
    "title": "Cowboys & Aliens",
    "year": 2011,
    "director": "Jon Favreau",
    "genre": "Action",
    "artworkUrl": "/posters/13bc208491a33ba1.webp"
  },
  {
    "title": "The Age of Adaline",
    "year": 2015,
    "director": "Lee Toland Krieger",
    "genre": "Fantasy",
    "artworkUrl": "/posters/10591f2d1a6980a7.webp"
  },
  {
    "title": "Midnight in Paris",
    "year": 2011,
    "director": "Woody Allen",
    "genre": "Fantasy",
    "artworkUrl": "/posters/6c80c664ab8851be.webp"
  },
  {
    "title": "The Exorcist",
    "year": 1973,
    "director": "William Friedkin",
    "genre": "Drama",
    "artworkUrl": "/posters/7b7ea3be6b3dfd2d.webp"
  },
  {
    "title": "Ocean's Thirteen",
    "year": 2007,
    "director": "Steven Soderbergh",
    "genre": "Crime",
    "artworkUrl": "/posters/f757dcc38c5f983e.webp"
  },
  {
    "title": "Night at the Museum: Battle of the Smithsonian",
    "year": 2009,
    "director": "Shawn Levy",
    "genre": "Adventure",
    "artworkUrl": "/posters/e823ab29499528d7.webp"
  },
  {
    "title": "Shrek Forever After",
    "year": 2010,
    "director": "Mike Mitchell",
    "genre": "Comedy",
    "artworkUrl": "/posters/1849eb679269d978.webp"
  },
  {
    "title": "The 40 Year Old Virgin",
    "year": 2005,
    "director": "Judd Apatow",
    "genre": "Comedy",
    "artworkUrl": "/posters/93ea6f724ac262f9.webp"
  },
  {
    "title": "The Conjuring 2",
    "year": 2016,
    "director": "James Wan",
    "genre": "Horror",
    "artworkUrl": "/posters/5db1b6ce42b0f0a9.webp"
  },
  {
    "title": "A.I. Artificial Intelligence",
    "year": 2001,
    "director": "Steven Spielberg",
    "genre": "Drama",
    "artworkUrl": "/posters/854bbe388b29de04.webp"
  },
  {
    "title": "The Purge: Anarchy",
    "year": 2014,
    "director": "James DeMonaco",
    "genre": "Horror",
    "artworkUrl": "/posters/fc9ac53d23d5eaca.webp"
  },
  {
    "title": "Despicable Me 3",
    "year": 2017,
    "director": "Kyle Balda",
    "genre": "Action",
    "artworkUrl": "/posters/0c86ed247cffadd6.webp"
  },
  {
    "title": "Paper Towns",
    "year": 2015,
    "director": "Jake Schreier",
    "genre": "Drama",
    "artworkUrl": "/posters/68a8b2f1a5303fc2.webp"
  },
  {
    "title": "Pitch Perfect 2",
    "year": 2015,
    "director": "Elizabeth Banks",
    "genre": "Comedy",
    "artworkUrl": "/posters/925c216f5c3ece7a.webp"
  },
  {
    "title": "Unbreakable",
    "year": 2000,
    "director": "M. Night Shyamalan",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/3cc73ce7d0c366b4.webp"
  },
  {
    "title": "The 5th Wave",
    "year": 2016,
    "director": "J Blakeson",
    "genre": "Adventure",
    "artworkUrl": "/posters/ce3f4312fecf0c88.webp"
  },
  {
    "title": "Nocturnal Animals",
    "year": 2016,
    "director": "Tom Ford",
    "genre": "Drama",
    "artworkUrl": "/posters/6096e990be44ef8d.webp"
  },
  {
    "title": "G.I. Joe: The Rise of Cobra",
    "year": 2009,
    "director": "Stephen Sommers",
    "genre": "Adventure",
    "artworkUrl": "/posters/9cfbae649c3f7983.webp"
  },
  {
    "title": "Rise of the Guardians",
    "year": 2012,
    "director": "Peter Ramsey",
    "genre": "Fantasy",
    "artworkUrl": "/posters/568dd61273aa85f3.webp"
  },
  {
    "title": "The Terminal",
    "year": 2004,
    "director": "Steven Spielberg",
    "genre": "Comedy",
    "artworkUrl": "/posters/15169f4ab377051e.webp"
  },
  {
    "title": "National Treasure",
    "year": 2004,
    "director": "Jon Turteltaub",
    "genre": "Adventure",
    "artworkUrl": "/posters/5e395f83331223a6.webp"
  },
  {
    "title": "Snow White and the Seven Dwarfs",
    "year": 1937,
    "director": "David Hand",
    "genre": "Fantasy",
    "artworkUrl": "/posters/6ec0ce0c0ea2d26b.webp"
  },
  {
    "title": "Dredd",
    "year": 2012,
    "director": "Pete Travis",
    "genre": "Action",
    "artworkUrl": "/posters/18aa72149f1b295f.webp"
  },
  {
    "title": "Predestination",
    "year": 2014,
    "director": "Michael Spierig",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/262d3e3197510d4c.webp"
  },
  {
    "title": "Megamind",
    "year": 2010,
    "director": "Tom McGrath",
    "genre": "Animation",
    "artworkUrl": "/posters/92fc3eaee76a02cc.webp"
  },
  {
    "title": "Mission: Impossible II",
    "year": 2000,
    "director": "John Woo",
    "genre": "Adventure",
    "artworkUrl": "/posters/561b0d5e32d68144.webp"
  },
  {
    "title": "The Help",
    "year": 2011,
    "director": "Tate Taylor",
    "genre": "Drama",
    "artworkUrl": "/posters/6e29d32c7f9c7aa3.webp"
  },
  {
    "title": "Chronicle",
    "year": 2012,
    "director": "Josh Trank",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/981747cec42eb337.webp"
  },
  {
    "title": "Gangs of New York",
    "year": 2002,
    "director": "Martin Scorsese",
    "genre": "Drama",
    "artworkUrl": "/posters/266df1a6ea4427cf.webp"
  },
  {
    "title": "Creed",
    "year": 2015,
    "director": "Ryan Coogler",
    "genre": "Drama",
    "artworkUrl": "/posters/4d4a5e5e8108739f.webp"
  },
  {
    "title": "Life",
    "year": 2017,
    "director": "Daniel Espinosa",
    "genre": "Horror",
    "artworkUrl": "/posters/d672948dfc5eb212.webp"
  },
  {
    "title": "Exodus: Gods and Kings",
    "year": 2014,
    "director": "Ridley Scott",
    "genre": "Adventure",
    "artworkUrl": "/posters/0a29abcc91846f44.webp"
  },
  {
    "title": "Blade",
    "year": 1998,
    "director": "Stephen Norrington",
    "genre": "Horror",
    "artworkUrl": "/posters/9e9266932a7c28c3.webp"
  },
  {
    "title": "The Italian Job",
    "year": 2003,
    "director": "F. Gary Gray",
    "genre": "Action",
    "artworkUrl": "/posters/34274a5c9cca53bd.webp"
  },
  {
    "title": "The Last Samurai",
    "year": 2003,
    "director": "Edward Zwick",
    "genre": "Drama",
    "artworkUrl": "/posters/a90e41c96d657f57.webp"
  },
  {
    "title": "Lost in Translation",
    "year": 2003,
    "director": "Sofia Coppola",
    "genre": "Drama",
    "artworkUrl": "/posters/c0f54a2762fa86a4.webp"
  },
  {
    "title": "The Pianist",
    "year": 2002,
    "director": "Roman Polanski",
    "genre": "Drama",
    "artworkUrl": "/posters/6805e2ac81b1f671.webp"
  },
  {
    "title": "The Intern",
    "year": 2015,
    "director": "Nancy Meyers",
    "genre": "Comedy",
    "artworkUrl": "/posters/ee650ec8495a840c.webp"
  },
  {
    "title": "Kung Fu Panda 2",
    "year": 2011,
    "director": "Jennifer Yuh Nelson",
    "genre": "Animation",
    "artworkUrl": "/posters/1212b7e517de72cf.webp"
  },
  {
    "title": "Les Misérables",
    "year": 2012,
    "director": "Tom Hooper",
    "genre": "Drama",
    "artworkUrl": "/posters/25fc87a04e330856.webp"
  },
  {
    "title": "The Little Mermaid",
    "year": 1989,
    "director": "Ron Clements",
    "genre": "Animation",
    "artworkUrl": "/posters/29d29f25958c9f2c.webp"
  },
  {
    "title": "Die Hard 2",
    "year": 1990,
    "director": "Renny Harlin",
    "genre": "Action",
    "artworkUrl": "/posters/bda06063d05d666a.webp"
  },
  {
    "title": "Love Actually",
    "year": 2003,
    "director": "Richard Curtis",
    "genre": "Comedy",
    "artworkUrl": "/posters/8b6f2d816da86384.webp"
  },
  {
    "title": "White House Down",
    "year": 2013,
    "director": "Roland Emmerich",
    "genre": "Action",
    "artworkUrl": "/posters/80a11a6195daa2e1.webp"
  },
  {
    "title": "Dumb and Dumber",
    "year": 1994,
    "director": "Peter Farrelly",
    "genre": "Comedy",
    "artworkUrl": "/posters/4ca977e020ff1158.webp"
  },
  {
    "title": "It Follows",
    "year": 2015,
    "director": "David Robert Mitchell",
    "genre": "Horror",
    "artworkUrl": "/posters/4b25735e09627307.webp"
  },
  {
    "title": "Night at the Museum: Secret of the Tomb",
    "year": 2014,
    "director": "Shawn Levy",
    "genre": "Adventure",
    "artworkUrl": "/posters/4b71a2a49fef49d4.webp"
  },
  {
    "title": "The Babadook",
    "year": 2014,
    "director": "Jennifer Kent",
    "genre": "Drama",
    "artworkUrl": "/posters/2acc00d86741b0ab.webp"
  },
  {
    "title": "Heat",
    "year": 1995,
    "director": "Michael Mann",
    "genre": "Action",
    "artworkUrl": "/posters/ea9f14bb7d7ae384.webp"
  },
  {
    "title": "Underworld: Awakening",
    "year": 2012,
    "director": "Måns Mårlind",
    "genre": "Fantasy",
    "artworkUrl": "/posters/afcd8ffb8befb36b.webp"
  },
  {
    "title": "The Hurt Locker",
    "year": 2008,
    "director": "Kathryn Bigelow",
    "genre": "Drama",
    "artworkUrl": "/posters/28aff236f9e574bc.webp"
  },
  {
    "title": "Yes Man",
    "year": 2008,
    "director": "Peyton Reed",
    "genre": "Comedy",
    "artworkUrl": "/posters/20f45cc454a7b68c.webp"
  },
  {
    "title": "Madagascar: Escape 2 Africa",
    "year": 2008,
    "director": "Eric Darnell",
    "genre": "Family",
    "artworkUrl": "/posters/d8e624c05c0ffeaf.webp"
  },
  {
    "title": "The Host",
    "year": 2013,
    "director": "Andrew Niccol",
    "genre": "Action",
    "artworkUrl": "/posters/334ef7d79de12916.webp"
  },
  {
    "title": "The Giver",
    "year": 2014,
    "director": "Phillip Noyce",
    "genre": "Drama",
    "artworkUrl": "/posters/4dbb7b4df1161122.webp"
  },
  {
    "title": "The Proposal",
    "year": 2009,
    "director": "Anne Fletcher",
    "genre": "Comedy",
    "artworkUrl": "/posters/997fb1bdc8d6fcc9.webp"
  },
  {
    "title": "Madagascar 3: Europe's Most Wanted",
    "year": 2012,
    "director": "Conrad Vernon",
    "genre": "Animation",
    "artworkUrl": "/posters/c902d7b42f8fe198.webp"
  },
  {
    "title": "Jumper",
    "year": 2008,
    "director": "Doug Liman",
    "genre": "Adventure",
    "artworkUrl": "/posters/31d0d5f28943c953.webp"
  },
  {
    "title": "Gattaca",
    "year": 1997,
    "director": "Andrew Niccol",
    "genre": "Thriller",
    "artworkUrl": "/posters/763c605662245c99.webp"
  },
  {
    "title": "Rocky",
    "year": 1976,
    "director": "John G. Avildsen",
    "genre": "Drama",
    "artworkUrl": "/posters/624f425fb0d85d84.webp"
  },
  {
    "title": "Jack Reacher: Never Go Back",
    "year": 2016,
    "director": "Edward Zwick",
    "genre": "Action",
    "artworkUrl": "/posters/28837f25714a3030.webp"
  },
  {
    "title": "Constantine",
    "year": 2005,
    "director": "Francis Lawrence",
    "genre": "Drama",
    "artworkUrl": "/posters/1c86286775d0c628.webp"
  },
  {
    "title": "The Girl on the Train",
    "year": 2016,
    "director": "Tate Taylor",
    "genre": "Crime",
    "artworkUrl": "/posters/b9ec724bf6089218.webp"
  },
  {
    "title": "Pearl Harbor",
    "year": 2001,
    "director": "Michael Bay",
    "genre": "History",
    "artworkUrl": "/posters/8a5dc8a826112211.webp"
  },
  {
    "title": "Black Hawk Down",
    "year": 2001,
    "director": "Ridley Scott",
    "genre": "Action",
    "artworkUrl": "/posters/0b81a3e9d9c18589.webp"
  },
  {
    "title": "The Expendables 3",
    "year": 2014,
    "director": "Patrick Hughes",
    "genre": "Action",
    "artworkUrl": "/posters/d928d402ac8c084d.webp"
  },
  {
    "title": "Don't Breathe",
    "year": 2016,
    "director": "Fede Alvarez",
    "genre": "Crime",
    "artworkUrl": "/posters/49e288291b64d7f8.webp"
  },
  {
    "title": "Baywatch",
    "year": 2017,
    "director": "Seth Gordon",
    "genre": "Action",
    "artworkUrl": "/posters/712a52e91cf582a5.webp"
  },
  {
    "title": "Paul",
    "year": 2011,
    "director": "Greg Mottola",
    "genre": "Adventure",
    "artworkUrl": "/posters/8987c62dc83e3b74.webp"
  },
  {
    "title": "The World's End",
    "year": 2013,
    "director": "Edgar Wright",
    "genre": "Comedy",
    "artworkUrl": "/posters/cd2f14a3354bc014.webp"
  },
  {
    "title": "28 Days Later",
    "year": 2002,
    "director": "Danny Boyle",
    "genre": "Horror",
    "artworkUrl": "/posters/1282cd6e21836fca.webp"
  },
  {
    "title": "Speed",
    "year": 1994,
    "director": "Jan de Bont",
    "genre": "Action",
    "artworkUrl": "/posters/03780a95d9f6e3c1.webp"
  },
  {
    "title": "The Island",
    "year": 2005,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/c58ea191aa51a1d3.webp"
  },
  {
    "title": "Pitch Black",
    "year": 2000,
    "director": "David Twohy",
    "genre": "Thriller",
    "artworkUrl": "/posters/dc0732c2bf9ee892.webp"
  },
  {
    "title": "Pretty Woman",
    "year": 1990,
    "director": "Garry Marshall",
    "genre": "Romance",
    "artworkUrl": "/posters/385485d2cdd34858.webp"
  },
  {
    "title": "Gangster Squad",
    "year": 2013,
    "director": "Ruben Fleischer",
    "genre": "Crime",
    "artworkUrl": "/posters/e0f66bd4aa864ebb.webp"
  },
  {
    "title": "Everest",
    "year": 2015,
    "director": "Baltasar Kormákur",
    "genre": "Adventure",
    "artworkUrl": "/posters/5bf078f516586426.webp"
  },
  {
    "title": "Cloudy with a Chance of Meatballs",
    "year": 2009,
    "director": "Phil Lord",
    "genre": "Animation",
    "artworkUrl": "/posters/7c41bc76b80fc769.webp"
  },
  {
    "title": "Bolt",
    "year": 2008,
    "director": "Chris Williams",
    "genre": "Animation",
    "artworkUrl": "/posters/7344e8859ad884bc.webp"
  },
  {
    "title": "The Jungle Book",
    "year": 1967,
    "director": "Wolfgang Reitherman",
    "genre": "Family",
    "artworkUrl": "/posters/0be54d19b666c940.webp"
  },
  {
    "title": "The Dictator",
    "year": 2012,
    "director": "Larry Charles",
    "genre": "Comedy",
    "artworkUrl": "/posters/f18ff6c27acf0d05.webp"
  },
  {
    "title": "National Treasure: Book of Secrets",
    "year": 2007,
    "director": "Jon Turteltaub",
    "genre": "Action",
    "artworkUrl": "/posters/91991aee5f64700d.webp"
  },
  {
    "title": "The Good Dinosaur",
    "year": 2015,
    "director": "Peter Sohn",
    "genre": "Adventure",
    "artworkUrl": "/posters/0353435b041bb401.webp"
  },
  {
    "title": "Alice Through the Looking Glass",
    "year": 2016,
    "director": "James Bobin",
    "genre": "Family",
    "artworkUrl": "/posters/ed918a7aef1f5e2d.webp"
  },
  {
    "title": "Insidious",
    "year": 2010,
    "director": "James Wan",
    "genre": "Horror",
    "artworkUrl": "/posters/0254c26c0369d19e.webp"
  },
  {
    "title": "Sleepy Hollow",
    "year": 1999,
    "director": "Tim Burton",
    "genre": "Drama",
    "artworkUrl": "/posters/7499a4b35e7f6c81.webp"
  },
  {
    "title": "Hachi: A Dog's Tale",
    "year": 2009,
    "director": "Lasse Hallström",
    "genre": "Drama",
    "artworkUrl": "/posters/87b651b890ce9608.webp"
  },
  {
    "title": "10 Things I Hate About You",
    "year": 1999,
    "director": "Gil Junger",
    "genre": "Comedy",
    "artworkUrl": "/posters/0ef979e2e269249a.webp"
  },
  {
    "title": "Rain Man",
    "year": 1988,
    "director": "Barry Levinson",
    "genre": "Drama",
    "artworkUrl": "/posters/2953ab212a45e2ad.webp"
  },
  {
    "title": "Cinderella",
    "year": 1950,
    "director": "Clyde Geronimi",
    "genre": "Family",
    "artworkUrl": "/posters/264e6d79f3b996df.webp"
  },
  {
    "title": "Ghost Rider",
    "year": 2007,
    "director": "Mark Steven Johnson",
    "genre": "Thriller",
    "artworkUrl": "/posters/16c69caa7017b82e.webp"
  },
  {
    "title": "Evil Dead",
    "year": 2013,
    "director": "Fede Alvarez",
    "genre": "Horror",
    "artworkUrl": "/posters/8546eeb9819519f4.webp"
  },
  {
    "title": "The Fast and the Furious: Tokyo Drift",
    "year": 2006,
    "director": "Justin Lin",
    "genre": "Action",
    "artworkUrl": "/posters/35f592da2f92fe34.webp"
  },
  {
    "title": "Grown Ups",
    "year": 2010,
    "director": "Dennis Dugan",
    "genre": "Comedy",
    "artworkUrl": "/posters/172fe67ec2248ccc.webp"
  },
  {
    "title": "Total Recall",
    "year": 1990,
    "director": "Paul Verhoeven",
    "genre": "Action",
    "artworkUrl": "/posters/03fe050c3d368c04.webp"
  },
  {
    "title": "Sweeney Todd: The Demon Barber of Fleet Street",
    "year": 2007,
    "director": "Tim Burton",
    "genre": "Drama",
    "artworkUrl": "/posters/dae4da5a443df873.webp"
  },
  {
    "title": "The Tourist",
    "year": 2010,
    "director": "Florian Henckel von Donnersmarck",
    "genre": "Action",
    "artworkUrl": "/posters/55fafd11e161216c.webp"
  },
  {
    "title": "Meet the Parents",
    "year": 2000,
    "director": "Jay Roach",
    "genre": "Comedy",
    "artworkUrl": "/posters/fc1a9e02d225fac5.webp"
  },
  {
    "title": "Monty Python and the Holy Grail",
    "year": 1975,
    "director": "Terry Gilliam",
    "genre": "Adventure",
    "artworkUrl": "/posters/3b8098d14960cd3f.webp"
  },
  {
    "title": "Hercules",
    "year": 1997,
    "director": "Ron Clements",
    "genre": "Animation",
    "artworkUrl": "/posters/5522a89cfa2f3630.webp"
  },
  {
    "title": "The A-Team",
    "year": 2010,
    "director": "Joe Carnahan",
    "genre": "Thriller",
    "artworkUrl": "/posters/c57d398fc82de611.webp"
  },
  {
    "title": "Due Date",
    "year": 2010,
    "director": "Todd Phillips",
    "genre": "Comedy",
    "artworkUrl": "/posters/e11397de9d2f4a93.webp"
  },
  {
    "title": "Top Gun",
    "year": 1986,
    "director": "Tony Scott",
    "genre": "Action",
    "artworkUrl": "/posters/762e31c5847f03f1.webp"
  },
  {
    "title": "Sex Tape",
    "year": 2014,
    "director": "Jake Kasdan",
    "genre": "Comedy",
    "artworkUrl": "/posters/9bed87ea2fa172b1.webp"
  },
  {
    "title": "Bad Boys",
    "year": 1995,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/15123ef335e3e578.webp"
  },
  {
    "title": "The Transporter",
    "year": 2002,
    "director": "Louis Leterrier",
    "genre": "Action",
    "artworkUrl": "/posters/65c2b6c3bba00e24.webp"
  },
  {
    "title": "Zero Dark Thirty",
    "year": 2012,
    "director": "Kathryn Bigelow",
    "genre": "Thriller",
    "artworkUrl": "/posters/d391d9ede432288b.webp"
  },
  {
    "title": "Hitch",
    "year": 2005,
    "director": "Andy Tennant",
    "genre": "Comedy",
    "artworkUrl": "/posters/7b83fdef94bb6255.webp"
  },
  {
    "title": "The Ring",
    "year": 2002,
    "director": "Gore Verbinski",
    "genre": "Horror",
    "artworkUrl": "/posters/4ca5c364bba23ea5.webp"
  },
  {
    "title": "Tarzan",
    "year": 1999,
    "director": "Kevin Lima",
    "genre": "Adventure",
    "artworkUrl": "/posters/10e60aeb60ddda91.webp"
  },
  {
    "title": "The Others",
    "year": 2001,
    "director": "Alejandro Amenábar",
    "genre": "Horror",
    "artworkUrl": "/posters/07a5f370b599e7fa.webp"
  },
  {
    "title": "Don Jon",
    "year": 2013,
    "director": "Joseph Gordon-Levitt",
    "genre": "Romance",
    "artworkUrl": "/posters/a9bdcb729d72bdb0.webp"
  },
  {
    "title": "Hercules",
    "year": 2014,
    "director": "Brett Ratner",
    "genre": "Action",
    "artworkUrl": "/posters/02d4668ab3cacfec.webp"
  },
  {
    "title": "Batman Returns",
    "year": 1992,
    "director": "Tim Burton",
    "genre": "Action",
    "artworkUrl": "/posters/e94df2bb355b3a5d.webp"
  },
  {
    "title": "True Grit",
    "year": 2010,
    "director": "Joel Coen",
    "genre": "Drama",
    "artworkUrl": "/posters/9da9d5cbf185eb01.webp"
  },
  {
    "title": "Central Intelligence",
    "year": 2016,
    "director": "Rawson Marshall Thurber",
    "genre": "Action",
    "artworkUrl": "/posters/279f18361ea1cc18.webp"
  },
  {
    "title": "Lion",
    "year": 2016,
    "director": "Garth Davis",
    "genre": "Drama",
    "artworkUrl": "/posters/dc93c96bb17155e1.webp"
  },
  {
    "title": "Bridesmaids",
    "year": 2011,
    "director": "Paul Feig",
    "genre": "Comedy",
    "artworkUrl": "/posters/2e8e4bf3b2e08a5d.webp"
  },
  {
    "title": "The Internship",
    "year": 2013,
    "director": "Shawn Levy",
    "genre": "Comedy",
    "artworkUrl": "/posters/1748f068ccd87fcd.webp"
  },
  {
    "title": "The Wizard of Oz",
    "year": 1939,
    "director": "Victor Fleming",
    "genre": "Adventure",
    "artworkUrl": "/posters/7322e5fa230d7f07.webp"
  },
  {
    "title": "The Place Beyond the Pines",
    "year": 2013,
    "director": "Derek Cianfrance",
    "genre": "Drama",
    "artworkUrl": "/posters/229e09ce30406e2e.webp"
  },
  {
    "title": "The Danish Girl",
    "year": 2015,
    "director": "Tom Hooper",
    "genre": "Drama",
    "artworkUrl": "/posters/b1fd3057fa1d4bfa.webp"
  },
  {
    "title": "Escape Plan",
    "year": 2013,
    "director": "Mikael Håfström",
    "genre": "Action",
    "artworkUrl": "/posters/fc97a21cc54aa4d8.webp"
  },
  {
    "title": "Into the Woods",
    "year": 2014,
    "director": "Rob Marshall",
    "genre": "Fantasy",
    "artworkUrl": "/posters/ac76771ba8476eef.webp"
  },
  {
    "title": "Percy Jackson: Sea of Monsters",
    "year": 2013,
    "director": "Thor Freudenthal",
    "genre": "Adventure",
    "artworkUrl": "/posters/b79a6b08bff5a713.webp"
  },
  {
    "title": "Ace Ventura: Pet Detective",
    "year": 1994,
    "director": "Tom Shadyac",
    "genre": "Comedy",
    "artworkUrl": "/posters/503c737df5bfb93b.webp"
  },
  {
    "title": "The Adjustment Bureau",
    "year": 2011,
    "director": "George Nolfi",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/909812c5d71316aa.webp"
  },
  {
    "title": "8 Mile",
    "year": 2002,
    "director": "Curtis Hanson",
    "genre": "Drama",
    "artworkUrl": "/posters/d8181c18a82c963c.webp"
  },
  {
    "title": "The Karate Kid",
    "year": 2010,
    "director": "Harald Zwart",
    "genre": "Action",
    "artworkUrl": "/posters/34eb74762e55c6d8.webp"
  },
  {
    "title": "War for the Planet of the Apes",
    "year": 2017,
    "director": "Matt Reeves",
    "genre": "Drama",
    "artworkUrl": "/posters/2e438ba77ad8b243.webp"
  },
  {
    "title": "Van Helsing",
    "year": 2004,
    "director": "Stephen Sommers",
    "genre": "Horror",
    "artworkUrl": "/posters/84e541679127e7f7.webp"
  },
  {
    "title": "Lock, Stock and Two Smoking Barrels",
    "year": 1998,
    "director": "Guy Ritchie",
    "genre": "Comedy",
    "artworkUrl": "/posters/55aa77ffa46bbc51.webp"
  },
  {
    "title": "Inside Man",
    "year": 2006,
    "director": "Spike Lee",
    "genre": "Crime",
    "artworkUrl": "/posters/ae40c1d2b858085f.webp"
  },
  {
    "title": "The Chronicles of Narnia: Prince Caspian",
    "year": 2008,
    "director": "Andrew Adamson",
    "genre": "Adventure",
    "artworkUrl": "/posters/a5eabc94ad270ee8.webp"
  },
  {
    "title": "Identity Thief",
    "year": 2013,
    "director": "Seth Gordon",
    "genre": "Comedy",
    "artworkUrl": "/posters/2e929436db6a8027.webp"
  },
  {
    "title": "Training Day",
    "year": 2001,
    "director": "Antoine Fuqua",
    "genre": "Action",
    "artworkUrl": "/posters/155b19c6c00b0816.webp"
  },
  {
    "title": "Alien³",
    "year": 1992,
    "director": "David Fincher",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/5095893466be5f99.webp"
  },
  {
    "title": "Sucker Punch",
    "year": 2011,
    "director": "Zack Snyder",
    "genre": "Action",
    "artworkUrl": "/posters/237b0132f87aca10.webp"
  },
  {
    "title": "Love, Rosie",
    "year": 2014,
    "director": "Christian Ditter",
    "genre": "Comedy",
    "artworkUrl": "/posters/4ff4861ca0c73d2f.webp"
  },
  {
    "title": "The Illusionist",
    "year": 2006,
    "director": "Neil Burger",
    "genre": "Fantasy",
    "artworkUrl": "/posters/8c83849aac42182f.webp"
  },
  {
    "title": "London Has Fallen",
    "year": 2016,
    "director": "Babak Najafi",
    "genre": "Action",
    "artworkUrl": "/posters/2eee62e172e90943.webp"
  },
  {
    "title": "The Mortal Instruments: City of Bones",
    "year": 2013,
    "director": "Harald Zwart",
    "genre": "Action",
    "artworkUrl": "/posters/5297658710803b16.webp"
  },
  {
    "title": "From Dusk Till Dawn",
    "year": 1996,
    "director": "Robert Rodriguez",
    "genre": "Horror",
    "artworkUrl": "/posters/7add71836cf5ef4f.webp"
  },
  {
    "title": "One Hundred and One Dalmatians",
    "year": 1961,
    "director": "Hamilton Luske",
    "genre": "Adventure",
    "artworkUrl": "/posters/75d4c1bbe6d82f77.webp"
  },
  {
    "title": "American Reunion",
    "year": 2012,
    "director": "Jon Hurwitz",
    "genre": "Comedy",
    "artworkUrl": "/posters/3760d1c0c9392dec.webp"
  },
  {
    "title": "Mrs. Doubtfire",
    "year": 1993,
    "director": "Chris Columbus",
    "genre": "Comedy",
    "artworkUrl": "/posters/3a3480012c993086.webp"
  },
  {
    "title": "Apollo 13",
    "year": 1995,
    "director": "Ron Howard",
    "genre": "Drama",
    "artworkUrl": "/posters/19995c194265214e.webp"
  },
  {
    "title": "Bad Teacher",
    "year": 2011,
    "director": "Jake Kasdan",
    "genre": "Comedy",
    "artworkUrl": "/posters/b48996a8b188a28e.webp"
  },
  {
    "title": "Grease",
    "year": 1978,
    "director": "Randal Kleiser",
    "genre": "Romance",
    "artworkUrl": "/posters/2ac406f0fa2aba61.webp"
  },
  {
    "title": "Kung Fu Panda 3",
    "year": 2016,
    "director": "Jennifer Yuh Nelson",
    "genre": "Action",
    "artworkUrl": "/posters/270a3f288e562e86.webp"
  },
  {
    "title": "Gremlins",
    "year": 1984,
    "director": "Joe Dante",
    "genre": "Fantasy",
    "artworkUrl": "/posters/45c08fcbc3963fa2.webp"
  },
  {
    "title": "The Thing",
    "year": 1982,
    "director": "John Carpenter",
    "genre": "Horror",
    "artworkUrl": "/posters/1cd1f953a90763a7.webp"
  },
  {
    "title": "The Blind Side",
    "year": 2009,
    "director": "John Lee Hancock",
    "genre": "Drama",
    "artworkUrl": "/posters/d2a653149c488be3.webp"
  },
  {
    "title": "Signs",
    "year": 2002,
    "director": "M. Night Shyamalan",
    "genre": "Drama",
    "artworkUrl": "/posters/ccbfdadc82652f50.webp"
  },
  {
    "title": "Project X",
    "year": 2012,
    "director": "Nima Nourizadeh",
    "genre": "Comedy",
    "artworkUrl": "/posters/e7e5e2c4af292649.webp"
  },
  {
    "title": "Joy",
    "year": 2015,
    "director": "David O. Russell",
    "genre": "Drama",
    "artworkUrl": "/posters/f068d37a79d73740.webp"
  },
  {
    "title": "The Shallows",
    "year": 2016,
    "director": "Jaume Collet-Serra",
    "genre": "Horror",
    "artworkUrl": "/posters/53d280d1ada0ff6c.webp"
  },
  {
    "title": "Underworld: Blood Wars",
    "year": 2016,
    "director": "Anna Foerster",
    "genre": "Action",
    "artworkUrl": "/posters/c3843a853be87e35.webp"
  },
  {
    "title": "Resident Evil: Retribution",
    "year": 2012,
    "director": "Paul W.S. Anderson",
    "genre": "Action",
    "artworkUrl": "/posters/2ddcc868099bc33b.webp"
  },
  {
    "title": "Borat: Cultural Learnings of America for Make Benefit Glorious Nation of Kazakhstan",
    "year": 2006,
    "director": "Larry Charles",
    "genre": "Comedy",
    "artworkUrl": "/posters/f72712a1a03ee327.webp"
  },
  {
    "title": "There's Something About Mary",
    "year": 1998,
    "director": "Bobby Farrelly",
    "genre": "Romance",
    "artworkUrl": "/posters/b3506cf6b40ab52a.webp"
  },
  {
    "title": "Mr. Nobody",
    "year": 2009,
    "director": "Jaco Van Dormael",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/f2d49c1b7cbee5ac.webp"
  },
  {
    "title": "Face/Off",
    "year": 1997,
    "director": "John Woo",
    "genre": "Action",
    "artworkUrl": "/posters/3d6d236ad338ba41.webp"
  },
  {
    "title": "Shark Tale",
    "year": 2004,
    "director": "Vicky Jenson",
    "genre": "Animation",
    "artworkUrl": "/posters/bc466c74dcad4474.webp"
  },
  {
    "title": "2 Guns",
    "year": 2013,
    "director": "Baltasar Kormákur",
    "genre": "Action",
    "artworkUrl": "/posters/338f2465af33ee36.webp"
  },
  {
    "title": "Steve Jobs",
    "year": 2015,
    "director": "Danny Boyle",
    "genre": "Drama",
    "artworkUrl": "/posters/ba6c4839693d0222.webp"
  },
  {
    "title": "I Am Number Four",
    "year": 2011,
    "director": "D.J. Caruso",
    "genre": "Action",
    "artworkUrl": "/posters/1a95f96923d4c2ec.webp"
  },
  {
    "title": "Pain & Gain",
    "year": 2013,
    "director": "Michael Bay",
    "genre": "Thriller",
    "artworkUrl": "/posters/10c285d5be3e7e35.webp"
  },
  {
    "title": "The Heat",
    "year": 2013,
    "director": "Paul Feig",
    "genre": "Action",
    "artworkUrl": "/posters/5e438fd5af784ad4.webp"
  },
  {
    "title": "The Chronicles of Riddick",
    "year": 2004,
    "director": "David Twohy",
    "genre": "Action",
    "artworkUrl": "/posters/ffea665e0af8b410.webp"
  },
  {
    "title": "The Godfather: Part III",
    "year": 1990,
    "director": "Francis Ford Coppola",
    "genre": "Crime",
    "artworkUrl": "/posters/6cc6bcf36063744b.webp"
  },
  {
    "title": "Bad Boys II",
    "year": 2003,
    "director": "Michael Bay",
    "genre": "Adventure",
    "artworkUrl": "/posters/7d9fc8db88726c96.webp"
  },
  {
    "title": "Just Go with It",
    "year": 2011,
    "director": "Dennis Dugan",
    "genre": "Romance",
    "artworkUrl": "/posters/9f7b7481f6910482.webp"
  },
  {
    "title": "Annabelle",
    "year": 2014,
    "director": "John R. Leonetti",
    "genre": "Horror",
    "artworkUrl": "/posters/44b4abcb3b3497c9.webp"
  },
  {
    "title": "Starship Troopers",
    "year": 1997,
    "director": "Paul Verhoeven",
    "genre": "Adventure",
    "artworkUrl": "/posters/a31d7dd1d65ec3ab.webp"
  },
  {
    "title": "Equilibrium",
    "year": 2002,
    "director": "Kurt Wimmer",
    "genre": "Action",
    "artworkUrl": "/posters/756f64ca655fe3f1.webp"
  },
  {
    "title": "Man on Fire",
    "year": 2004,
    "director": "Tony Scott",
    "genre": "Action",
    "artworkUrl": "/posters/875f43f27d311dd7.webp"
  },
  {
    "title": "Knight and Day",
    "year": 2010,
    "director": "James Mangold",
    "genre": "Action",
    "artworkUrl": "/posters/43cfd5d4148b214a.webp"
  },
  {
    "title": "Jackie Brown",
    "year": 1997,
    "director": "Quentin Tarantino",
    "genre": "Comedy",
    "artworkUrl": "/posters/3bb47c28d8cfa439.webp"
  },
  {
    "title": "Spring Breakers",
    "year": 2013,
    "director": "Harmony Korine",
    "genre": "Drama",
    "artworkUrl": "/posters/7c4fa67c4c1a290d.webp"
  },
  {
    "title": "Horrible Bosses 2",
    "year": 2014,
    "director": "Sean Anders",
    "genre": "Comedy",
    "artworkUrl": "/posters/167efdc7bea47fbf.webp"
  },
  {
    "title": "The Huntsman: Winter's War",
    "year": 2016,
    "director": "Cedric Nicolas-Troyan",
    "genre": "Action",
    "artworkUrl": "/posters/93ff41caa5f979a5.webp"
  },
  {
    "title": "Hulk",
    "year": 2003,
    "director": "Ang Lee",
    "genre": "Drama",
    "artworkUrl": "/posters/fc492505b80c2b75.webp"
  },
  {
    "title": "Stand by Me",
    "year": 1986,
    "director": "Rob Reiner",
    "genre": "Crime",
    "artworkUrl": "/posters/baba11586c92ec22.webp"
  },
  {
    "title": "The Goonies",
    "year": 1985,
    "director": "Richard Donner",
    "genre": "Adventure",
    "artworkUrl": "/posters/41b29d08cab51005.webp"
  },
  {
    "title": "Need for Speed",
    "year": 2014,
    "director": "Scott Waugh",
    "genre": "Action",
    "artworkUrl": "/posters/de3d6161466bc552.webp"
  },
  {
    "title": "Interview with the Vampire",
    "year": 1994,
    "director": "Neil Jordan",
    "genre": "Horror",
    "artworkUrl": "/posters/21d69db1e0a95e34.webp"
  },
  {
    "title": "Alice in Wonderland",
    "year": 1951,
    "director": "Hamilton Luske",
    "genre": "Animation",
    "artworkUrl": "/posters/ec7d8e0eff206521.webp"
  },
  {
    "title": "The Game",
    "year": 1997,
    "director": "David Fincher",
    "genre": "Drama",
    "artworkUrl": "/posters/2e53d657920ce9a1.webp"
  },
  {
    "title": "Blade II",
    "year": 2002,
    "director": "Guillermo del Toro",
    "genre": "Fantasy",
    "artworkUrl": "/posters/b7355e729223e89d.webp"
  },
  {
    "title": "Hellboy II: The Golden Army",
    "year": 2008,
    "director": "Guillermo del Toro",
    "genre": "Adventure",
    "artworkUrl": "/posters/a3a92419515729dd.webp"
  },
  {
    "title": "The Chronicles of Narnia: The Voyage of the Dawn Treader",
    "year": 2010,
    "director": "Michael Apted",
    "genre": "Adventure",
    "artworkUrl": "/posters/a72dde43c53d71c0.webp"
  },
  {
    "title": "Manchester by the Sea",
    "year": 2016,
    "director": "Kenneth Lonergan",
    "genre": "Drama",
    "artworkUrl": "/posters/8b1224475ae93e2c.webp"
  },
  {
    "title": "Collateral Beauty",
    "year": 2016,
    "director": "David Frankel",
    "genre": "Drama",
    "artworkUrl": "/posters/7c9ee481da091668.webp"
  },
  {
    "title": "Daredevil",
    "year": 2003,
    "director": "Mark Steven Johnson",
    "genre": "Fantasy",
    "artworkUrl": "/posters/67250cbd3912cb32.webp"
  },
  {
    "title": "Lone Survivor",
    "year": 2013,
    "director": "Peter Berg",
    "genre": "Action",
    "artworkUrl": "/posters/6e7e2e7f8969c7c5.webp"
  },
  {
    "title": "Underworld: Evolution",
    "year": 2006,
    "director": "Len Wiseman",
    "genre": "Fantasy",
    "artworkUrl": "/posters/1e6b6f539baf2517.webp"
  },
  {
    "title": "RED 2",
    "year": 2013,
    "director": "Dean Parisot",
    "genre": "Action",
    "artworkUrl": "/posters/f5d50443bd9727f9.webp"
  },
  {
    "title": "The Monuments Men",
    "year": 2014,
    "director": "George Clooney",
    "genre": "War",
    "artworkUrl": "/posters/0576160d46675151.webp"
  },
  {
    "title": "Mars Attacks!",
    "year": 1996,
    "director": "Tim Burton",
    "genre": "Comedy",
    "artworkUrl": "/posters/2c27267295daba62.webp"
  },
  {
    "title": "The Emperor's New Groove",
    "year": 2000,
    "director": "Mark Dindal",
    "genre": "Adventure",
    "artworkUrl": "/posters/8a8b512f3369b704.webp"
  },
  {
    "title": "Home",
    "year": 2015,
    "director": "Tim Johnson",
    "genre": "Fantasy",
    "artworkUrl": "/posters/e9419b65240adf9c.webp"
  },
  {
    "title": "Rear Window",
    "year": 1954,
    "director": "Alfred Hitchcock",
    "genre": "Drama",
    "artworkUrl": "/posters/a838cdd3d8008db8.webp"
  },
  {
    "title": "Brokeback Mountain",
    "year": 2005,
    "director": "Ang Lee",
    "genre": "Drama",
    "artworkUrl": "/posters/d5b41d6a8a61fdc4.webp"
  },
  {
    "title": "Batman Forever",
    "year": 1995,
    "director": "Joel Schumacher",
    "genre": "Action",
    "artworkUrl": "/posters/7eeb031a03d66a4c.webp"
  },
  {
    "title": "Knowing",
    "year": 2009,
    "director": "Alex Proyas",
    "genre": "Action",
    "artworkUrl": "/posters/2dc161faaa201b13.webp"
  },
  {
    "title": "The Book Thief",
    "year": 2013,
    "director": "Brian Percival",
    "genre": "Drama",
    "artworkUrl": "/posters/ff14fd3b5501492d.webp"
  },
  {
    "title": "Hotel Transylvania 2",
    "year": 2015,
    "director": "Genndy Tartakovsky",
    "genre": "Animation",
    "artworkUrl": "/posters/588512ef0e10bccc.webp"
  },
  {
    "title": "American Gangster",
    "year": 2007,
    "director": "Ridley Scott",
    "genre": "Drama",
    "artworkUrl": "/posters/c24b5279283b0029.webp"
  },
  {
    "title": "The Aviator",
    "year": 2004,
    "director": "Martin Scorsese",
    "genre": "Drama",
    "artworkUrl": "/posters/f1f8e0dbd8856520.webp"
  },
  {
    "title": "The Sorcerer's Apprentice",
    "year": 2010,
    "director": "Jon Turteltaub",
    "genre": "Fantasy",
    "artworkUrl": "/posters/bbf4f2e051cf2fa3.webp"
  },
  {
    "title": "The Polar Express",
    "year": 2004,
    "director": "Robert Zemeckis",
    "genre": "Adventure",
    "artworkUrl": "/posters/63d5bb0c6daed372.webp"
  },
  {
    "title": "First Blood",
    "year": 1982,
    "director": "Ted Kotcheff",
    "genre": "Action",
    "artworkUrl": "/posters/2c3a812094bf700b.webp"
  },
  {
    "title": "Anchorman: The Legend of Ron Burgundy",
    "year": 2004,
    "director": "Adam McKay",
    "genre": "Comedy",
    "artworkUrl": "/posters/6f9e74f1898e6788.webp"
  },
  {
    "title": "Law Abiding Citizen",
    "year": 2009,
    "director": "F. Gary Gray",
    "genre": "Drama",
    "artworkUrl": "/posters/88b68920c41724ad.webp"
  },
  {
    "title": "Lemony Snicket's A Series of Unfortunate Events",
    "year": 2004,
    "director": "Brad Silberling",
    "genre": "Adventure",
    "artworkUrl": "/posters/829c9601d00df2da.webp"
  },
  {
    "title": "Scream",
    "year": 1996,
    "director": "Wes Craven",
    "genre": "Crime",
    "artworkUrl": "/posters/268b33e3d150497e.webp"
  },
  {
    "title": "Déjà Vu",
    "year": 2006,
    "director": "Tony Scott",
    "genre": "Action",
    "artworkUrl": "/posters/5b888642779ecc51.webp"
  },
  {
    "title": "The Princess Bride",
    "year": 1987,
    "director": "Rob Reiner",
    "genre": "Adventure",
    "artworkUrl": "/posters/d3fbf74ad8539f42.webp"
  },
  {
    "title": "The Town",
    "year": 2010,
    "director": "Ben Affleck",
    "genre": "Crime",
    "artworkUrl": "/posters/2d20511b3a00d666.webp"
  },
  {
    "title": "Enchanted",
    "year": 2007,
    "director": "Kevin Lima",
    "genre": "Comedy",
    "artworkUrl": "/posters/bda810d7543aec6f.webp"
  },
  {
    "title": "The Fighter",
    "year": 2010,
    "director": "David O. Russell",
    "genre": "Drama",
    "artworkUrl": "/posters/5fbebd5b37d0f885.webp"
  },
  {
    "title": "Gone in Sixty Seconds",
    "year": 2000,
    "director": "Dominic Sena",
    "genre": "Action",
    "artworkUrl": "/posters/1442b3cd99d2f541.webp"
  },
  {
    "title": "Pocahontas",
    "year": 1995,
    "director": "Mike Gabriel",
    "genre": "Adventure",
    "artworkUrl": "/posters/fff52cbb48cbc9f0.webp"
  },
  {
    "title": "King Arthur: Legend of the Sword",
    "year": 2017,
    "director": "Guy Ritchie",
    "genre": "Action",
    "artworkUrl": "/posters/734c42974ec2b130.webp"
  },
  {
    "title": "Carrie",
    "year": 2013,
    "director": "Kimberly Peirce",
    "genre": "Drama",
    "artworkUrl": "/posters/6c89ff75dd616943.webp"
  },
  {
    "title": "xXx: Return of Xander Cage",
    "year": 2017,
    "director": "D.J. Caruso",
    "genre": "Action",
    "artworkUrl": "/posters/dcf2cf552748094d.webp"
  },
  {
    "title": "Shooter",
    "year": 2007,
    "director": "Antoine Fuqua",
    "genre": "Action",
    "artworkUrl": "/posters/08ed4baf0905b565.webp"
  },
  {
    "title": "RoboCop",
    "year": 1987,
    "director": "Paul Verhoeven",
    "genre": "Action",
    "artworkUrl": "/posters/d4747fa7328c0f8e.webp"
  },
  {
    "title": "A Million Ways to Die in the West",
    "year": 2014,
    "director": "Seth MacFarlane",
    "genre": "Comedy",
    "artworkUrl": "/posters/ba67686f06913f71.webp"
  },
  {
    "title": "Crimson Peak",
    "year": 2015,
    "director": "Guillermo del Toro",
    "genre": "Mystery",
    "artworkUrl": "/posters/4faabd6e7685adcc.webp"
  },
  {
    "title": "The Boy in the Striped Pyjamas",
    "year": 2008,
    "director": "Mark Herman",
    "genre": "War",
    "artworkUrl": "/posters/ba16500353c90b5e.webp"
  },
  {
    "title": "Neighbors 2: Sorority Rising",
    "year": 2016,
    "director": "Nicholas Stoller",
    "genre": "Comedy",
    "artworkUrl": "/posters/918a8ab0fd12d9a8.webp"
  },
  {
    "title": "Anastasia",
    "year": 1997,
    "director": "Gary Goldman",
    "genre": "Animation",
    "artworkUrl": "/posters/892844046abba5ba.webp"
  },
  {
    "title": "Deepwater Horizon",
    "year": 2016,
    "director": "Peter Berg",
    "genre": "Drama",
    "artworkUrl": "/posters/606eba60eefb4810.webp"
  },
  {
    "title": "Collateral",
    "year": 2004,
    "director": "Michael Mann",
    "genre": "Drama",
    "artworkUrl": "/posters/23c2f51f293dc89d.webp"
  },
  {
    "title": "The Grey",
    "year": 2012,
    "director": "Joe Carnahan",
    "genre": "Action",
    "artworkUrl": "/posters/8d3e5d209d101338.webp"
  },
  {
    "title": "Beetlejuice",
    "year": 1988,
    "director": "Tim Burton",
    "genre": "Fantasy",
    "artworkUrl": "/posters/a9e3e606a9d2df2a.webp"
  },
  {
    "title": "The Rock",
    "year": 1996,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/8e0789f0e81814dd.webp"
  },
  {
    "title": "Mystic River",
    "year": 2003,
    "director": "Clint Eastwood",
    "genre": "Thriller",
    "artworkUrl": "/posters/88f67873fb3150c3.webp"
  },
  {
    "title": "The Lego Batman Movie",
    "year": 2017,
    "director": "Chris McKay",
    "genre": "Action",
    "artworkUrl": "/posters/e5a6d77eff46bf34.webp"
  },
  {
    "title": "Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb",
    "year": 1964,
    "director": "Stanley Kubrick",
    "genre": "Drama",
    "artworkUrl": "/posters/bb1ab9a89c6fe5bb.webp"
  },
  {
    "title": "The Witch",
    "year": 2016,
    "director": "Robert Eggers",
    "genre": "Mystery",
    "artworkUrl": "/posters/807cf73a03bfc302.webp"
  },
  {
    "title": "The Iron Giant",
    "year": 1999,
    "director": "Brad Bird",
    "genre": "Adventure",
    "artworkUrl": "/posters/d4f1e122947f6269.webp"
  },
  {
    "title": "Scary Movie",
    "year": 2000,
    "director": "Keenen Ivory Wayans",
    "genre": "Comedy",
    "artworkUrl": "/posters/5062e34e13940b8e.webp"
  },
  {
    "title": "Parker",
    "year": 2013,
    "director": "Taylor Hackford",
    "genre": "Action",
    "artworkUrl": "/posters/e38fe36c04a122cb.webp"
  },
  {
    "title": "The Other Woman",
    "year": 2014,
    "director": "Nick Cassavetes",
    "genre": "Comedy",
    "artworkUrl": "/posters/6efea83328a1154c.webp"
  },
  {
    "title": "Who Framed Roger Rabbit",
    "year": 1988,
    "director": "Robert Zemeckis",
    "genre": "Fantasy",
    "artworkUrl": "/posters/463fdd53bfb9cffd.webp"
  },
  {
    "title": "The Great Wall",
    "year": 2016,
    "director": "Zhang Yimou",
    "genre": "Action",
    "artworkUrl": "/posters/6c306ff429b5397b.webp"
  },
  {
    "title": "Monsters vs Aliens",
    "year": 2009,
    "director": "Conrad Vernon",
    "genre": "Animation",
    "artworkUrl": "/posters/19f2d9c875891d75.webp"
  },
  {
    "title": "Casablanca",
    "year": 1942,
    "director": "Michael Curtiz",
    "genre": "Drama",
    "artworkUrl": "/posters/742c397906e7c2b1.webp"
  },
  {
    "title": "Battle: Los Angeles",
    "year": 2011,
    "director": "Jonathan Liebesman",
    "genre": "Action",
    "artworkUrl": "/posters/c61c53172c2406d8.webp"
  },
  {
    "title": "Wrath of the Titans",
    "year": 2012,
    "director": "Jonathan Liebesman",
    "genre": "Adventure",
    "artworkUrl": "/posters/cb676d937b439c64.webp"
  },
  {
    "title": "Happy Feet",
    "year": 2006,
    "director": "George Miller",
    "genre": "Animation",
    "artworkUrl": "/posters/d161b8a2a11257dd.webp"
  },
  {
    "title": "Liar Liar",
    "year": 1997,
    "director": "Tom Shadyac",
    "genre": "Comedy",
    "artworkUrl": "/posters/dd29d7deb1520242.webp"
  },
  {
    "title": "Lincoln",
    "year": 2012,
    "director": "Steven Spielberg",
    "genre": "History",
    "artworkUrl": "/posters/9398d09f54d176a5.webp"
  },
  {
    "title": "xXx",
    "year": 2002,
    "director": "Rob Cohen",
    "genre": "Action",
    "artworkUrl": "/posters/80d649e2fc838972.webp"
  },
  {
    "title": "Mama",
    "year": 2013,
    "director": "Andy Muschietti",
    "genre": "Horror",
    "artworkUrl": "/posters/86b08364118d406c.webp"
  },
  {
    "title": "Bambi",
    "year": 1942,
    "director": "David Hand",
    "genre": "Animation",
    "artworkUrl": "/posters/cc1434020918ca28.webp"
  },
  {
    "title": "Batman & Robin",
    "year": 1997,
    "director": "Joel Schumacher",
    "genre": "Action",
    "artworkUrl": "/posters/cf5d255168c13847.webp"
  },
  {
    "title": "Underworld: Rise of the Lycans",
    "year": 2009,
    "director": "Patrick Tatopoulos",
    "genre": "Fantasy",
    "artworkUrl": "/posters/69f321b83a7e2989.webp"
  },
  {
    "title": "Lara Croft Tomb Raider: The Cradle of Life",
    "year": 2003,
    "director": "Jan de Bont",
    "genre": "Action",
    "artworkUrl": "/posters/2ddd249cb5eef771.webp"
  },
  {
    "title": "How the Grinch Stole Christmas",
    "year": 2000,
    "director": "Ron Howard",
    "genre": "Family",
    "artworkUrl": "/posters/3f3758051da339a6.webp"
  },
  {
    "title": "Transformers: The Last Knight",
    "year": 2017,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/68729ef0c3393952.webp"
  },
  {
    "title": "The Mist",
    "year": 2007,
    "director": "Frank Darabont",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/b4ed0e21dc8510f5.webp"
  },
  {
    "title": "Unbroken",
    "year": 2014,
    "director": "Angelina Jolie",
    "genre": "Drama",
    "artworkUrl": "/posters/2380b941961af0b7.webp"
  },
  {
    "title": "Mamma Mia!",
    "year": 2008,
    "director": "Phyllida Lloyd",
    "genre": "Comedy",
    "artworkUrl": "/posters/2f9612bee738d6b1.webp"
  },
  {
    "title": "Robin Hood",
    "year": 2010,
    "director": "Ridley Scott",
    "genre": "Action",
    "artworkUrl": "/posters/0c1fe15a702161b1.webp"
  },
  {
    "title": "The Judge",
    "year": 2014,
    "director": "David Dobkin",
    "genre": "Drama",
    "artworkUrl": "/posters/3369ea3b3543b2bf.webp"
  },
  {
    "title": "Superman Returns",
    "year": 2006,
    "director": "Bryan Singer",
    "genre": "Adventure",
    "artworkUrl": "/posters/a3adf2992417500f.webp"
  },
  {
    "title": "Dirty Grandpa",
    "year": 2016,
    "director": "Dan Mazer",
    "genre": "Comedy",
    "artworkUrl": "/posters/8725089a04f61535.webp"
  },
  {
    "title": "The Untouchables",
    "year": 1987,
    "director": "Brian De Palma",
    "genre": "Crime",
    "artworkUrl": "/posters/11847e6df5c3dd95.webp"
  },
  {
    "title": "The Mummy: Tomb of the Dragon Emperor",
    "year": 2008,
    "director": "Rob Cohen",
    "genre": "Adventure",
    "artworkUrl": "/posters/5b4740bc548689b4.webp"
  },
  {
    "title": "Final Destination",
    "year": 2000,
    "director": "James Wong",
    "genre": "Horror",
    "artworkUrl": "/posters/e9bf5eac6bb459ff.webp"
  },
  {
    "title": "If I Stay",
    "year": 2014,
    "director": "R.J. Cutler",
    "genre": "Drama",
    "artworkUrl": "/posters/c5ee91fda68a2067.webp"
  },
  {
    "title": "Allied",
    "year": 2016,
    "director": "Robert Zemeckis",
    "genre": "Action",
    "artworkUrl": "/posters/d1fcf54381db0b8d.webp"
  },
  {
    "title": "The Devil's Advocate",
    "year": 1997,
    "director": "Taylor Hackford",
    "genre": "Drama",
    "artworkUrl": "/posters/df2881994da63baf.webp"
  },
  {
    "title": "Pinocchio",
    "year": 1940,
    "director": "Hamilton Luske",
    "genre": "Animation",
    "artworkUrl": "/posters/0979e5cb510f4eb1.webp"
  },
  {
    "title": "Meet the Fockers",
    "year": 2004,
    "director": "Jay Roach",
    "genre": "Comedy",
    "artworkUrl": "/posters/27be72c7b450073d.webp"
  },
  {
    "title": "This Means War",
    "year": 2012,
    "director": "McG",
    "genre": "Action",
    "artworkUrl": "/posters/b13bb7b76ba9f04b.webp"
  },
  {
    "title": "Brother Bear",
    "year": 2003,
    "director": "Aaron Blaise",
    "genre": "Adventure",
    "artworkUrl": "/posters/fe47893fdb7a2244.webp"
  },
  {
    "title": "Moneyball",
    "year": 2011,
    "director": "Bennett Miller",
    "genre": "Drama",
    "artworkUrl": "/posters/01817147dbf36ce3.webp"
  },
  {
    "title": "Romeo + Juliet",
    "year": 1996,
    "director": "Baz Luhrmann",
    "genre": "Drama",
    "artworkUrl": "/posters/fefa0505660c9612.webp"
  },
  {
    "title": "Wedding Crashers",
    "year": 2005,
    "director": "David Dobkin",
    "genre": "Comedy",
    "artworkUrl": "/posters/8b3b99d8894b2727.webp"
  },
  {
    "title": "Pride & Prejudice",
    "year": 2005,
    "director": "Joe Wright",
    "genre": "Drama",
    "artworkUrl": "/posters/cb20a8a1880092fa.webp"
  },
  {
    "title": "21",
    "year": 2008,
    "director": "Robert Luketic",
    "genre": "Drama",
    "artworkUrl": "/posters/8c15c88b20dc272c.webp"
  },
  {
    "title": "The Other Guys",
    "year": 2010,
    "director": "Adam McKay",
    "genre": "Action",
    "artworkUrl": "/posters/8664e47c44142b31.webp"
  },
  {
    "title": "The Visit",
    "year": 2015,
    "director": "M. Night Shyamalan",
    "genre": "Horror",
    "artworkUrl": "/posters/c8bc52f11edf9075.webp"
  },
  {
    "title": "Bridget Jones's Diary",
    "year": 2001,
    "director": "Sharon Maguire",
    "genre": "Comedy",
    "artworkUrl": "/posters/51773aa89d0674d8.webp"
  },
  {
    "title": "Marley & Me",
    "year": 2008,
    "director": "David Frankel",
    "genre": "Comedy",
    "artworkUrl": "/posters/8619b25794158466.webp"
  },
  {
    "title": "War Dogs",
    "year": 2016,
    "director": "Todd Phillips",
    "genre": "Comedy",
    "artworkUrl": "/posters/5378c46d387def94.webp"
  },
  {
    "title": "Alien: Resurrection",
    "year": 1997,
    "director": "Jean-Pierre Jeunet",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/c3d892b55a94fa35.webp"
  },
  {
    "title": "17 Again",
    "year": 2009,
    "director": "Burr Steers",
    "genre": "Comedy",
    "artworkUrl": "/posters/824ba277d28ab995.webp"
  },
  {
    "title": "Robots",
    "year": 2005,
    "director": "Chris Wedge",
    "genre": "Animation",
    "artworkUrl": "/posters/8119a412c88f604c.webp"
  },
  {
    "title": "Resident Evil: Afterlife",
    "year": 2010,
    "director": "Paul W.S. Anderson",
    "genre": "Action",
    "artworkUrl": "/posters/37bf76ca6979df5d.webp"
  },
  {
    "title": "Ghost",
    "year": 1990,
    "director": "Jerry Zucker",
    "genre": "Fantasy",
    "artworkUrl": "/posters/6bed926ce8b73861.webp"
  },
  {
    "title": "Straight Outta Compton",
    "year": 2015,
    "director": "F. Gary Gray",
    "genre": "Drama",
    "artworkUrl": "/posters/2570d74835e32662.webp"
  },
  {
    "title": "Peter Pan",
    "year": 1953,
    "director": "Clyde Geronimi",
    "genre": "Animation",
    "artworkUrl": "/posters/c969321e3e54a596.webp"
  },
  {
    "title": "American Pie 2",
    "year": 2001,
    "director": "J.B. Rogers",
    "genre": "Comedy",
    "artworkUrl": "/posters/fb3e839382a93ff2.webp"
  },
  {
    "title": "Penguins of Madagascar",
    "year": 2014,
    "director": "Eric Darnell",
    "genre": "Family",
    "artworkUrl": "/posters/1449b53ea0e16431.webp"
  },
  {
    "title": "1408",
    "year": 2007,
    "director": "Mikael Håfström",
    "genre": "Horror",
    "artworkUrl": "/posters/8d83084335950d0f.webp"
  },
  {
    "title": "The DUFF",
    "year": 2015,
    "director": "Ari Sandel",
    "genre": "Romance",
    "artworkUrl": "/posters/b537f356f7e9acf8.webp"
  },
  {
    "title": "Dirty Dancing",
    "year": 1987,
    "director": "Emile Ardolino",
    "genre": "Drama",
    "artworkUrl": "/posters/be04877ca3409889.webp"
  },
  {
    "title": "Lilo & Stitch",
    "year": 2002,
    "director": "Dean DeBlois",
    "genre": "Animation",
    "artworkUrl": "/posters/fe0324f7f453dc9e.webp"
  },
  {
    "title": "Public Enemies",
    "year": 2009,
    "director": "Michael Mann",
    "genre": "History",
    "artworkUrl": "/posters/566063654502ebea.webp"
  },
  {
    "title": "Lethal Weapon",
    "year": 1987,
    "director": "Richard Donner",
    "genre": "Adventure",
    "artworkUrl": "/posters/a3d966fa0a624928.webp"
  },
  {
    "title": "No Strings Attached",
    "year": 2011,
    "director": "Ivan Reitman",
    "genre": "Comedy",
    "artworkUrl": "/posters/0975145834b17306.webp"
  },
  {
    "title": "Zoolander",
    "year": 2001,
    "director": "Ben Stiller",
    "genre": "Comedy",
    "artworkUrl": "/posters/2be4602c87bc883c.webp"
  },
  {
    "title": "Safe House",
    "year": 2012,
    "director": "Daniel Espinosa",
    "genre": "Action",
    "artworkUrl": "/posters/02dd756a4c02f82f.webp"
  },
  {
    "title": "Death Proof",
    "year": 2007,
    "director": "Quentin Tarantino",
    "genre": "Action",
    "artworkUrl": "/posters/ce250a4f54f39207.webp"
  },
  {
    "title": "47 Ronin",
    "year": 2013,
    "director": "Carl Rinsch",
    "genre": "Drama",
    "artworkUrl": "/posters/fe710f54c42bac9d.webp"
  },
  {
    "title": "Lord of War",
    "year": 2005,
    "director": "Andrew Niccol",
    "genre": "Crime",
    "artworkUrl": "/posters/110d973214758dc8.webp"
  },
  {
    "title": "Lucky Number Slevin",
    "year": 2006,
    "director": "Paul McGuigan",
    "genre": "Drama",
    "artworkUrl": "/posters/3f3a68164d261e3c.webp"
  },
  {
    "title": "The Purge: Election Year",
    "year": 2016,
    "director": "James DeMonaco",
    "genre": "Action",
    "artworkUrl": "/posters/4bfe0922e71dc855.webp"
  },
  {
    "title": "Journey to the Center of the Earth",
    "year": 2008,
    "director": "Eric Brevig",
    "genre": "Action",
    "artworkUrl": "/posters/3b45ffa5c1d975e9.webp"
  },
  {
    "title": "Blow",
    "year": 2001,
    "director": "Ted Demme",
    "genre": "Crime",
    "artworkUrl": "/posters/d0c5a6544ba94d7a.webp"
  },
  {
    "title": "Paranormal Activity",
    "year": 2007,
    "director": "Oren Peli",
    "genre": "Horror",
    "artworkUrl": "/posters/f803b4331d53ac95.webp"
  },
  {
    "title": "Contagion",
    "year": 2011,
    "director": "Steven Soderbergh",
    "genre": "Drama",
    "artworkUrl": "/posters/611cb3e231821bc9.webp"
  },
  {
    "title": "Moulin Rouge!",
    "year": 2001,
    "director": "Baz Luhrmann",
    "genre": "Drama",
    "artworkUrl": "/posters/b210cab57066f914.webp"
  },
  {
    "title": "The Golden Compass",
    "year": 2007,
    "director": "Chris Weitz",
    "genre": "Adventure",
    "artworkUrl": "/posters/2a0edab33c79bdf8.webp"
  },
  {
    "title": "The Last Witch Hunter",
    "year": 2015,
    "director": "Breck Eisner",
    "genre": "Fantasy",
    "artworkUrl": "/posters/44478ace6419fe03.webp"
  },
  {
    "title": "L.A. Confidential",
    "year": 1997,
    "director": "Curtis Hanson",
    "genre": "Crime",
    "artworkUrl": "/posters/d3736190e0f21e70.webp"
  },
  {
    "title": "Ferris Bueller's Day Off",
    "year": 1986,
    "director": "John Hughes",
    "genre": "Comedy",
    "artworkUrl": "/posters/5e1041281c67eefb.webp"
  },
  {
    "title": "The Hitchhiker's Guide to the Galaxy",
    "year": 2005,
    "director": "Garth Jennings",
    "genre": "Adventure",
    "artworkUrl": "/posters/1ae361c670a2f1d6.webp"
  },
  {
    "title": "Side Effects",
    "year": 2013,
    "director": "Steven Soderbergh",
    "genre": "Thriller",
    "artworkUrl": "/posters/f88d31d0e163eb3f.webp"
  },
  {
    "title": "Contact",
    "year": 1997,
    "director": "Robert Zemeckis",
    "genre": "Drama",
    "artworkUrl": "/posters/13e0a5880fc6703b.webp"
  },
  {
    "title": "Hail, Caesar!",
    "year": 2016,
    "director": "Joel Coen",
    "genre": "Comedy",
    "artworkUrl": "/posters/7173beabedf00373.webp"
  },
  {
    "title": "Space Jam",
    "year": 1996,
    "director": "Joe Pytka",
    "genre": "Animation",
    "artworkUrl": "/posters/194effbe575ec7fe.webp"
  },
  {
    "title": "Sleeping Beauty",
    "year": 1959,
    "director": "Clyde Geronimi",
    "genre": "Fantasy",
    "artworkUrl": "/posters/115b67093271f41b.webp"
  },
  {
    "title": "The Vow",
    "year": 2012,
    "director": "Michael Sucsy",
    "genre": "Drama",
    "artworkUrl": "/posters/8aaa0a18364a80de.webp"
  },
  {
    "title": "Fear and Loathing in Las Vegas",
    "year": 1998,
    "director": "Terry Gilliam",
    "genre": "Adventure",
    "artworkUrl": "/posters/5569d1c87b3a98a7.webp"
  },
  {
    "title": "Power Rangers",
    "year": 2017,
    "director": "Dean Israelite",
    "genre": "Action",
    "artworkUrl": "/posters/55cf3cf9704d25d7.webp"
  },
  {
    "title": "Antz",
    "year": 1998,
    "director": "Eric Darnell",
    "genre": "Adventure",
    "artworkUrl": "/posters/333445621a60b0cc.webp"
  },
  {
    "title": "Sin City: A Dame to Kill For",
    "year": 2014,
    "director": "Robert Rodriguez",
    "genre": "Crime",
    "artworkUrl": "/posters/3cab8192028db3e7.webp"
  },
  {
    "title": "Notting Hill",
    "year": 1999,
    "director": "Roger Michell",
    "genre": "Romance",
    "artworkUrl": "/posters/34a7d0940573ded7.webp"
  },
  {
    "title": "Ip Man",
    "year": 2008,
    "director": "Wilson Yip",
    "genre": "Drama",
    "artworkUrl": "/posters/db1f36126c830a09.webp"
  },
  {
    "title": "Resident Evil: Extinction",
    "year": 2007,
    "director": "Russell Mulcahy",
    "genre": "Horror",
    "artworkUrl": "/posters/643b4e1db74f5191.webp"
  },
  {
    "title": "Hell or High Water",
    "year": 2016,
    "director": "David Mackenzie",
    "genre": "Crime",
    "artworkUrl": "/posters/48b90cb5c83aa46c.webp"
  },
  {
    "title": "Panic Room",
    "year": 2002,
    "director": "David Fincher",
    "genre": "Crime",
    "artworkUrl": "/posters/30aa052a1d8e8bd2.webp"
  },
  {
    "title": "Gods of Egypt",
    "year": 2016,
    "director": "Alex Proyas",
    "genre": "Fantasy",
    "artworkUrl": "/posters/41f684dc7781a88d.webp"
  },
  {
    "title": "Dear John",
    "year": 2010,
    "director": "Lasse Hallström",
    "genre": "Drama",
    "artworkUrl": "/posters/48dd5a42e51eeaec.webp"
  },
  {
    "title": "In the Heart of the Sea",
    "year": 2015,
    "director": "Ron Howard",
    "genre": "Thriller",
    "artworkUrl": "/posters/e9df4733d2d56cdd.webp"
  },
  {
    "title": "Warrior",
    "year": 2011,
    "director": "Gavin O'Connor",
    "genre": "Action",
    "artworkUrl": "/posters/e3d4e074b0546e54.webp"
  },
  {
    "title": "Abraham Lincoln: Vampire Hunter",
    "year": 2012,
    "director": "Timur Bekmambetov",
    "genre": "Action",
    "artworkUrl": "/posters/a0f4bc1f3766502b.webp"
  },
  {
    "title": "Hannibal",
    "year": 2001,
    "director": "Ridley Scott",
    "genre": "Crime",
    "artworkUrl": "/posters/090539a6f4418703.webp"
  },
  {
    "title": "Orphan",
    "year": 2009,
    "director": "Jaume Collet-Serra",
    "genre": "Horror",
    "artworkUrl": "/posters/bcc4502893a4e58f.webp"
  },
  {
    "title": "Pompeii",
    "year": 2014,
    "director": "Paul W.S. Anderson",
    "genre": "Action",
    "artworkUrl": "/posters/5e7c2ae00008b6a1.webp"
  },
  {
    "title": "The Princess and the Frog",
    "year": 2009,
    "director": "Ron Clements",
    "genre": "Romance",
    "artworkUrl": "/posters/082fb8d864b0b914.webp"
  },
  {
    "title": "9",
    "year": 2009,
    "director": "Shane Acker",
    "genre": "Action",
    "artworkUrl": "/posters/d08f6cbd0ad1e792.webp"
  },
  {
    "title": "Con Air",
    "year": 1997,
    "director": "Simon West",
    "genre": "Action",
    "artworkUrl": "/posters/45d6e68665fd36cf.webp"
  },
  {
    "title": "Saw II",
    "year": 2005,
    "director": "Darren Lynn Bousman",
    "genre": "Horror",
    "artworkUrl": "/posters/0f86f0083205a8a2.webp"
  },
  {
    "title": "Unknown",
    "year": 2011,
    "director": "Jaume Collet-Serra",
    "genre": "Action",
    "artworkUrl": "/posters/ecbed21c8b13e65e.webp"
  },
  {
    "title": "The Aristocats",
    "year": 1970,
    "director": "Wolfgang Reitherman",
    "genre": "Animation",
    "artworkUrl": "/posters/be7a90e39a4d218b.webp"
  },
  {
    "title": "Serenity",
    "year": 2005,
    "director": "Joss Whedon",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/1925c6a91c2a95b3.webp"
  },
  {
    "title": "50/50",
    "year": 2011,
    "director": "Jonathan Levine",
    "genre": "Comedy",
    "artworkUrl": "/posters/33a6994729ac1b26.webp"
  },
  {
    "title": "Bad Moms",
    "year": 2016,
    "director": "Jon Lucas",
    "genre": "Comedy",
    "artworkUrl": "/posters/9f49f197c74ff367.webp"
  },
  {
    "title": "Resident Evil: Apocalypse",
    "year": 2004,
    "director": "Alexander Witt",
    "genre": "Horror",
    "artworkUrl": "/posters/4cb4eb7440b55152.webp"
  },
  {
    "title": "Begin Again",
    "year": 2013,
    "director": "John Carney",
    "genre": "Comedy",
    "artworkUrl": "/posters/c155d5e5a691c558.webp"
  },
  {
    "title": "Snowden",
    "year": 2016,
    "director": "Oliver Stone",
    "genre": "Drama",
    "artworkUrl": "/posters/f4ba720ef57ad126.webp"
  },
  {
    "title": "Hanna",
    "year": 2011,
    "director": "Joe Wright",
    "genre": "Action",
    "artworkUrl": "/posters/68523c4fe745a043.webp"
  },
  {
    "title": "The Last Stand",
    "year": 2013,
    "director": "Kim Jee-woon",
    "genre": "Action",
    "artworkUrl": "/posters/7b8530ab53228742.webp"
  },
  {
    "title": "The Machinist",
    "year": 2004,
    "director": "Brad Anderson",
    "genre": "Thriller",
    "artworkUrl": "/posters/377cc288b6bc670e.webp"
  },
  {
    "title": "R.I.P.D.",
    "year": 2013,
    "director": "Robert Schwentke",
    "genre": "Fantasy",
    "artworkUrl": "/posters/dd670d7293e1ad7c.webp"
  },
  {
    "title": "Blade: Trinity",
    "year": 2004,
    "director": "David S. Goyer",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/dd53f3dd30ad9c53.webp"
  },
  {
    "title": "The Call",
    "year": 2013,
    "director": "Brad Anderson",
    "genre": "Crime",
    "artworkUrl": "/posters/a98005ea861c8c9b.webp"
  },
  {
    "title": "The Green Hornet",
    "year": 2011,
    "director": "Michel Gondry",
    "genre": "Action",
    "artworkUrl": "/posters/a6003b048be98cd2.webp"
  },
  {
    "title": "The Beach",
    "year": 2000,
    "director": "Danny Boyle",
    "genre": "Drama",
    "artworkUrl": "/posters/68561ef35001b6f6.webp"
  },
  {
    "title": "Planet of the Apes",
    "year": 2001,
    "director": "Tim Burton",
    "genre": "Thriller",
    "artworkUrl": "/posters/2bd78eb1f3fd3421.webp"
  },
  {
    "title": "Finding Neverland",
    "year": 2004,
    "director": "Marc Forster",
    "genre": "Drama",
    "artworkUrl": "/posters/88f9661ed05a6f32.webp"
  },
  {
    "title": "Love & Other Drugs",
    "year": 2010,
    "director": "Edward Zwick",
    "genre": "Drama",
    "artworkUrl": "/posters/23aaa0bdfd6c314f.webp"
  },
  {
    "title": "Enemy of the State",
    "year": 1998,
    "director": "Tony Scott",
    "genre": "Action",
    "artworkUrl": "/posters/e1dfb2c71677c995.webp"
  },
  {
    "title": "Black Mass",
    "year": 2015,
    "director": "Scott Cooper",
    "genre": "Crime",
    "artworkUrl": "/posters/488d708bc713252f.webp"
  },
  {
    "title": "13 Going on 30",
    "year": 2004,
    "director": "Gary Winick",
    "genre": "Comedy",
    "artworkUrl": "/posters/50b7e34fc20b9dca.webp"
  },
  {
    "title": "The Holiday",
    "year": 2006,
    "director": "Nancy Meyers",
    "genre": "Comedy",
    "artworkUrl": "/posters/b9bc9d1647635172.webp"
  },
  {
    "title": "Atlantis: The Lost Empire",
    "year": 2001,
    "director": "Gary Trousdale",
    "genre": "Animation",
    "artworkUrl": "/posters/47ea44c5693f212b.webp"
  },
  {
    "title": "Saving Mr. Banks",
    "year": 2013,
    "director": "John Lee Hancock",
    "genre": "Comedy",
    "artworkUrl": "/posters/d50620244de773fd.webp"
  },
  {
    "title": "Knocked Up",
    "year": 2007,
    "director": "Judd Apatow",
    "genre": "Comedy",
    "artworkUrl": "/posters/bcb719d616453870.webp"
  },
  {
    "title": "Rush Hour",
    "year": 1998,
    "director": "Brett Ratner",
    "genre": "Action",
    "artworkUrl": "/posters/a8082f90c786c67a.webp"
  },
  {
    "title": "Charlie's Angels",
    "year": 2000,
    "director": "McG",
    "genre": "Action",
    "artworkUrl": "/posters/aa608578da7d08f3.webp"
  },
  {
    "title": "Apocalypto",
    "year": 2006,
    "director": "Mel Gibson",
    "genre": "Action",
    "artworkUrl": "/posters/fcd69f1a15b9ed70.webp"
  },
  {
    "title": "Up in the Air",
    "year": 2009,
    "director": "Jason Reitman",
    "genre": "Drama",
    "artworkUrl": "/posters/44a95722d4cf9af8.webp"
  },
  {
    "title": "Citizen Kane",
    "year": 1941,
    "director": "Orson Welles",
    "genre": "Mystery",
    "artworkUrl": "/posters/5701bbde179ddf86.webp"
  },
  {
    "title": "Lady and the Tramp",
    "year": 1955,
    "director": "Hamilton Luske",
    "genre": "Family",
    "artworkUrl": "/posters/34e0c54cafc1f528.webp"
  },
  {
    "title": "AVP: Alien vs. Predator",
    "year": 2004,
    "director": "Paul W.S. Anderson",
    "genre": "Adventure",
    "artworkUrl": "/posters/9c29449ffaaf096d.webp"
  },
  {
    "title": "The Fugitive",
    "year": 1993,
    "director": "Andrew Davis",
    "genre": "Adventure",
    "artworkUrl": "/posters/e396489a2da1ec83.webp"
  },
  {
    "title": "The Woman in Black",
    "year": 2012,
    "director": "James Watkins",
    "genre": "Drama",
    "artworkUrl": "/posters/37a6c9c7987d0f63.webp"
  },
  {
    "title": "Insidious: Chapter 2",
    "year": 2013,
    "director": "James Wan",
    "genre": "Horror",
    "artworkUrl": "/posters/2770a0d5a4b7b974.webp"
  },
  {
    "title": "Platoon",
    "year": 1986,
    "director": "Oliver Stone",
    "genre": "Drama",
    "artworkUrl": "/posters/fcd95270e3e185f3.webp"
  },
  {
    "title": "Big Eyes",
    "year": 2014,
    "director": "Tim Burton",
    "genre": "Drama",
    "artworkUrl": "/posters/37ce7aa92836947f.webp"
  },
  {
    "title": "Mechanic: Resurrection",
    "year": 2016,
    "director": "Dennis Gansel",
    "genre": "Action",
    "artworkUrl": "/posters/04361e5172962e04.webp"
  },
  {
    "title": "Mad Max",
    "year": 1979,
    "director": "George Miller",
    "genre": "Adventure",
    "artworkUrl": "/posters/733efe7cbfb1cb53.webp"
  },
  {
    "title": "Brooklyn",
    "year": 2015,
    "director": "John Crowley",
    "genre": "Drama",
    "artworkUrl": "/posters/75ce7914fe219161.webp"
  },
  {
    "title": "Let's Be Cops",
    "year": 2014,
    "director": "Luke Greenfield",
    "genre": "Comedy",
    "artworkUrl": "/posters/88cc5a36ac9f7709.webp"
  },
  {
    "title": "Predators",
    "year": 2010,
    "director": "Nimród Antal",
    "genre": "Action",
    "artworkUrl": "/posters/478810271c393123.webp"
  },
  {
    "title": "Life of Brian",
    "year": 1979,
    "director": "Terry Jones",
    "genre": "Comedy",
    "artworkUrl": "/posters/d0100b7eeac26738.webp"
  },
  {
    "title": "28 Weeks Later",
    "year": 2007,
    "director": "Juan Carlos Fresnadillo",
    "genre": "Horror",
    "artworkUrl": "/posters/ab6385d0fa53f9d7.webp"
  },
  {
    "title": "How to Be Single",
    "year": 2016,
    "director": "Christian Ditter",
    "genre": "Comedy",
    "artworkUrl": "/posters/87d87cccd5f1d970.webp"
  },
  {
    "title": "Seven Psychopaths",
    "year": 2012,
    "director": "Martin McDonagh",
    "genre": "Comedy",
    "artworkUrl": "/posters/06f147fa42242e62.webp"
  },
  {
    "title": "Surrogates",
    "year": 2009,
    "director": "Jonathan Mostow",
    "genre": "Action",
    "artworkUrl": "/posters/3787d9ebd0dac362.webp"
  },
  {
    "title": "Vacation",
    "year": 2015,
    "director": "John Francis Daley",
    "genre": "Comedy",
    "artworkUrl": "/posters/2fa0c9e80654c52a.webp"
  },
  {
    "title": "Mary Poppins",
    "year": 1964,
    "director": "Robert Stevenson",
    "genre": "Comedy",
    "artworkUrl": "/posters/4705bf62666ab35b.webp"
  },
  {
    "title": "Stardust",
    "year": 2007,
    "director": "Matthew Vaughn",
    "genre": "Adventure",
    "artworkUrl": "/posters/0b9fbb67d1717d77.webp"
  },
  {
    "title": "A Nightmare on Elm Street",
    "year": 1984,
    "director": "Wes Craven",
    "genre": "Horror",
    "artworkUrl": "/posters/d469cd430c27ecde.webp"
  },
  {
    "title": "Alvin and the Chipmunks",
    "year": 2007,
    "director": "Tim Hill",
    "genre": "Comedy",
    "artworkUrl": "/posters/137e4704579c2c4b.webp"
  },
  {
    "title": "The Mask of Zorro",
    "year": 1998,
    "director": "Martin Campbell",
    "genre": "Action",
    "artworkUrl": "/posters/7db1da5de3a94273.webp"
  },
  {
    "title": "Sunshine",
    "year": 2007,
    "director": "Danny Boyle",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/12d50f68a8c6e531.webp"
  },
  {
    "title": "3:10 to Yuma",
    "year": 2007,
    "director": "James Mangold",
    "genre": "Western",
    "artworkUrl": "/posters/08801a68e847cf23.webp"
  },
  {
    "title": "Bee Movie",
    "year": 2007,
    "director": "Steve Hickner",
    "genre": "Family",
    "artworkUrl": "/posters/b1732c3cf4b03cac.webp"
  },
  {
    "title": "Dumbo",
    "year": 1941,
    "director": "Samuel Armstrong",
    "genre": "Animation",
    "artworkUrl": "/posters/a463733ddef47fa7.webp"
  },
  {
    "title": "Death Race",
    "year": 2008,
    "director": "Paul W.S. Anderson",
    "genre": "Action",
    "artworkUrl": "/posters/5f4ff52c71881a09.webp"
  },
  {
    "title": "The Bling Ring",
    "year": 2013,
    "director": "Sofia Coppola",
    "genre": "Drama",
    "artworkUrl": "/posters/5ae278ec24edad75.webp"
  },
  {
    "title": "Why Him?",
    "year": 2016,
    "director": "John Hamburg",
    "genre": "Comedy",
    "artworkUrl": "/posters/cecc660c0dd80c7a.webp"
  },
  {
    "title": "The Smurfs",
    "year": 2011,
    "director": "Raja Gosnell",
    "genre": "Animation",
    "artworkUrl": "/posters/2c379b00e9eb8c4e.webp"
  },
  {
    "title": "Perfume: The Story of a Murderer",
    "year": 2006,
    "director": "Tom Tykwer",
    "genre": "Crime",
    "artworkUrl": "/posters/a1181f3c829c4771.webp"
  },
  {
    "title": "Valkyrie",
    "year": 2008,
    "director": "Bryan Singer",
    "genre": "Drama",
    "artworkUrl": "/posters/392ba8eb8c2dafdf.webp"
  },
  {
    "title": "GoldenEye",
    "year": 1995,
    "director": "Martin Campbell",
    "genre": "Adventure",
    "artworkUrl": "/posters/2be9add74519a54e.webp"
  },
  {
    "title": "Evan Almighty",
    "year": 2007,
    "director": "Tom Shadyac",
    "genre": "Fantasy",
    "artworkUrl": "/posters/b5f8547e562e46ff.webp"
  },
  {
    "title": "Forgetting Sarah Marshall",
    "year": 2008,
    "director": "Nicholas Stoller",
    "genre": "Comedy",
    "artworkUrl": "/posters/650986ecce847869.webp"
  },
  {
    "title": "Jack Ryan: Shadow Recruit",
    "year": 2014,
    "director": "Kenneth Branagh",
    "genre": "Action",
    "artworkUrl": "/posters/e159f03cd392a146.webp"
  },
  {
    "title": "Unstoppable",
    "year": 2010,
    "director": "Tony Scott",
    "genre": "Action",
    "artworkUrl": "/posters/6f19bae7dc545be4.webp"
  },
  {
    "title": "Trainwreck",
    "year": 2015,
    "director": "Judd Apatow",
    "genre": "Comedy",
    "artworkUrl": "/posters/cf1b944e28ac2767.webp"
  },
  {
    "title": "Chicken Run",
    "year": 2000,
    "director": "Nick Park",
    "genre": "Animation",
    "artworkUrl": "/posters/12e1106780218b6d.webp"
  },
  {
    "title": "Kingdom of Heaven",
    "year": 2005,
    "director": "Ridley Scott",
    "genre": "Drama",
    "artworkUrl": "/posters/92a5b5d9a5ac061c.webp"
  },
  {
    "title": "End of Watch",
    "year": 2012,
    "director": "David Ayer",
    "genre": "Crime",
    "artworkUrl": "/posters/f92ace14d3bb034a.webp"
  },
  {
    "title": "Jobs",
    "year": 2013,
    "director": "Joshua Michael Stern",
    "genre": "Drama",
    "artworkUrl": "/posters/5626aa015b5a3fc2.webp"
  },
  {
    "title": "Hitman: Agent 47",
    "year": 2015,
    "director": "Aleksander Bach",
    "genre": "Action",
    "artworkUrl": "/posters/7e5be6322d02ff04.webp"
  },
  {
    "title": "The Hunchback of Notre Dame",
    "year": 1996,
    "director": "Gary Trousdale",
    "genre": "Drama",
    "artworkUrl": "/posters/4cd34afdbced74e9.webp"
  },
  {
    "title": "Insomnia",
    "year": 2002,
    "director": "Christopher Nolan",
    "genre": "Crime",
    "artworkUrl": "/posters/96ed29c4d8ddc8af.webp"
  },
  {
    "title": "The League of Extraordinary Gentlemen",
    "year": 2003,
    "director": "Stephen Norrington",
    "genre": "Fantasy",
    "artworkUrl": "/posters/b480a52d0e8645e2.webp"
  },
  {
    "title": "The Last Airbender",
    "year": 2010,
    "director": "M. Night Shyamalan",
    "genre": "Action",
    "artworkUrl": "/posters/9a457051b9d14853.webp"
  },
  {
    "title": "Grown Ups 2",
    "year": 2013,
    "director": "Dennis Dugan",
    "genre": "Comedy",
    "artworkUrl": "/posters/1cc7da5d0395ce26.webp"
  },
  {
    "title": "Donnie Brasco",
    "year": 1997,
    "director": "Mike Newell",
    "genre": "Crime",
    "artworkUrl": "/posters/4d9ce9db9fdd22c7.webp"
  },
  {
    "title": "Meet Joe Black",
    "year": 1998,
    "director": "Martin Brest",
    "genre": "Fantasy",
    "artworkUrl": "/posters/d3b5ae461a6df3e1.webp"
  },
  {
    "title": "Lights Out",
    "year": 2016,
    "director": "David F. Sandberg",
    "genre": "Horror",
    "artworkUrl": "/posters/720f95d55872d84a.webp"
  },
  {
    "title": "Crash",
    "year": 2004,
    "director": "Paul Haggis",
    "genre": "Drama",
    "artworkUrl": "/posters/9ee3e5aa6846eee2.webp"
  },
  {
    "title": "Crank",
    "year": 2006,
    "director": "Brian Taylor",
    "genre": "Action",
    "artworkUrl": "/posters/35dac92bae1a6ac9.webp"
  },
  {
    "title": "Machete",
    "year": 2010,
    "director": "Robert Rodriguez",
    "genre": "Action",
    "artworkUrl": "/posters/4a1139995b40767b.webp"
  },
  {
    "title": "Ice Age: Collision Course",
    "year": 2016,
    "director": "Mike Thurmeier",
    "genre": "Adventure",
    "artworkUrl": "/posters/2238663c1a7e248e.webp"
  },
  {
    "title": "Pineapple Express",
    "year": 2008,
    "director": "David Gordon Green",
    "genre": "Action",
    "artworkUrl": "/posters/f0bfa2b97941897e.webp"
  },
  {
    "title": "Run All Night",
    "year": 2015,
    "director": "Jaume Collet-Serra",
    "genre": "Action",
    "artworkUrl": "/posters/4c11cc2414613276.webp"
  },
  {
    "title": "Ghost Rider: Spirit of Vengeance",
    "year": 2011,
    "director": "Brian Taylor",
    "genre": "Action",
    "artworkUrl": "/posters/eafefb287fd1972f.webp"
  },
  {
    "title": "Vertigo",
    "year": 1958,
    "director": "Alfred Hitchcock",
    "genre": "Mystery",
    "artworkUrl": "/posters/3e9e4ff4ba8c21be.webp"
  },
  {
    "title": "Once Upon a Time in the West",
    "year": 1968,
    "director": "Sergio Leone",
    "genre": "Western",
    "artworkUrl": "/posters/2ee9800347836ad8.webp"
  },
  {
    "title": "American Wedding",
    "year": 2003,
    "director": "Jesse Dylan",
    "genre": "Comedy",
    "artworkUrl": "/posters/f4858450711132d7.webp"
  },
  {
    "title": "Robin Hood",
    "year": 1973,
    "director": "Wolfgang Reitherman",
    "genre": "Animation",
    "artworkUrl": "/posters/d523a54c7e860a20.webp"
  },
  {
    "title": "Snitch",
    "year": 2013,
    "director": "Ric Roman Waugh",
    "genre": "Thriller",
    "artworkUrl": "/posters/f955a3a2382828bf.webp"
  },
  {
    "title": "Changeling",
    "year": 2008,
    "director": "Clint Eastwood",
    "genre": "Crime",
    "artworkUrl": "/posters/d0d524e31983c7ac.webp"
  },
  {
    "title": "The Walk",
    "year": 2015,
    "director": "Robert Zemeckis",
    "genre": "Adventure",
    "artworkUrl": "/posters/9626db5a9bebf8c2.webp"
  },
  {
    "title": "Invictus",
    "year": 2009,
    "director": "Clint Eastwood",
    "genre": "Drama",
    "artworkUrl": "/posters/1ffa045973607290.webp"
  },
  {
    "title": "Date Night",
    "year": 2010,
    "director": "Shawn Levy",
    "genre": "Comedy",
    "artworkUrl": "/posters/ab21d25930c13ea7.webp"
  },
  {
    "title": "Mirror Mirror",
    "year": 2012,
    "director": "Tarsem Singh",
    "genre": "Adventure",
    "artworkUrl": "/posters/d209391964f2e954.webp"
  },
  {
    "title": "Bridge to Terabithia",
    "year": 2007,
    "director": "Gábor Csupó",
    "genre": "Adventure",
    "artworkUrl": "/posters/700d58b6e29d36e4.webp"
  },
  {
    "title": "A Walk Among the Tombstones",
    "year": 2014,
    "director": "Scott Frank",
    "genre": "Crime",
    "artworkUrl": "/posters/5f62506415899545.webp"
  },
  {
    "title": "O Brother, Where Art Thou?",
    "year": 2000,
    "director": "Joel Coen",
    "genre": "Action",
    "artworkUrl": "/posters/cb5366acc110dc8c.webp"
  },
  {
    "title": "Epic",
    "year": 2013,
    "director": "Chris Wedge",
    "genre": "Animation",
    "artworkUrl": "/posters/6301055999790030.webp"
  },
  {
    "title": "Red Dragon",
    "year": 2002,
    "director": "Brett Ratner",
    "genre": "Crime",
    "artworkUrl": "/posters/c36711179cf88563.webp"
  },
  {
    "title": "Dumb and Dumber To",
    "year": 2014,
    "director": "Bobby Farrelly",
    "genre": "Comedy",
    "artworkUrl": "/posters/b7d816a228c14f6e.webp"
  },
  {
    "title": "Resident Evil: The Final Chapter",
    "year": 2016,
    "director": "Paul W.S. Anderson",
    "genre": "Action",
    "artworkUrl": "/posters/f4884ec60bc51422.webp"
  },
  {
    "title": "True Lies",
    "year": 1994,
    "director": "James Cameron",
    "genre": "Action",
    "artworkUrl": "/posters/0db374a3996d1934.webp"
  },
  {
    "title": "The Bucket List",
    "year": 2007,
    "director": "Rob Reiner",
    "genre": "Drama",
    "artworkUrl": "/posters/d6cb5ad4e5e00afa.webp"
  },
  {
    "title": "A Christmas Carol",
    "year": 2009,
    "director": "Robert Zemeckis",
    "genre": "Animation",
    "artworkUrl": "/posters/4502c213fe599502.webp"
  },
  {
    "title": "Match Point",
    "year": 2005,
    "director": "Woody Allen",
    "genre": "Drama",
    "artworkUrl": "/posters/73230ff093bc2669.webp"
  },
  {
    "title": "The Butler",
    "year": 2013,
    "director": "Lee Daniels",
    "genre": "Drama",
    "artworkUrl": "/posters/cf9c72789b22565c.webp"
  },
  {
    "title": "Unforgiven",
    "year": 1992,
    "director": "Clint Eastwood",
    "genre": "Western",
    "artworkUrl": "/posters/e596f68392126b52.webp"
  },
  {
    "title": "The Boy",
    "year": 2016,
    "director": "William Brent Bell",
    "genre": "Horror",
    "artworkUrl": "/posters/d76615d29e4ffb9b.webp"
  },
  {
    "title": "Ghostbusters II",
    "year": 1989,
    "director": "Ivan Reitman",
    "genre": "Comedy",
    "artworkUrl": "/posters/4d4300ca8d2fbd13.webp"
  },
  {
    "title": "The Patriot",
    "year": 2000,
    "director": "Roland Emmerich",
    "genre": "Drama",
    "artworkUrl": "/posters/bb7ab3722b5e7d0b.webp"
  },
  {
    "title": "Ace Ventura: When Nature Calls",
    "year": 1995,
    "director": "Steve Oedekerk",
    "genre": "Crime",
    "artworkUrl": "/posters/c3295affe07c6fd3.webp"
  },
  {
    "title": "Blue Jasmine",
    "year": 2013,
    "director": "Woody Allen",
    "genre": "Comedy",
    "artworkUrl": "/posters/08e1ef7805d268b1.webp"
  },
  {
    "title": "Still Alice",
    "year": 2014,
    "director": "Richard Glatzer",
    "genre": "Drama",
    "artworkUrl": "/posters/500de9a0729b7110.webp"
  },
  {
    "title": "Close Encounters of the Third Kind",
    "year": 1977,
    "director": "Steven Spielberg",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/9c340e3931ea3dfc.webp"
  },
  {
    "title": "Self/less",
    "year": 2015,
    "director": "Tarsem Singh",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/8309a01c34b95208.webp"
  },
  {
    "title": "Under the Skin",
    "year": 2014,
    "director": "Jonathan Glazer",
    "genre": "Thriller",
    "artworkUrl": "/posters/870b98b65ed89e69.webp"
  },
  {
    "title": "Over the Hedge",
    "year": 2006,
    "director": "Karey Kirkpatrick",
    "genre": "Comedy",
    "artworkUrl": "/posters/80ac848e9ce3781c.webp"
  },
  {
    "title": "Blue Is the Warmest Color",
    "year": 2013,
    "director": "Abdellatif Kechiche",
    "genre": "Romance",
    "artworkUrl": "/posters/3a1eeb59819450ea.webp"
  },
  {
    "title": "Serial (Bad) Weddings",
    "year": 2014,
    "director": "Philippe de Chauveron",
    "genre": "Comedy",
    "artworkUrl": "/posters/ccf8200a30d89689.webp"
  },
  {
    "title": "Die Another Day",
    "year": 2002,
    "director": "Lee Tamahori",
    "genre": "Adventure",
    "artworkUrl": "/posters/22436749641a7eee.webp"
  },
  {
    "title": "Transporter 3",
    "year": 2008,
    "director": "Olivier Megaton",
    "genre": "Action",
    "artworkUrl": "/posters/7b6630e18da35d29.webp"
  },
  {
    "title": "Planet Terror",
    "year": 2007,
    "director": "Robert Rodriguez",
    "genre": "Horror",
    "artworkUrl": "/posters/b601f60abbca8e8e.webp"
  },
  {
    "title": "Once Upon a Time in America",
    "year": 1984,
    "director": "Sergio Leone",
    "genre": "Drama",
    "artworkUrl": "/posters/c38f0765b414999b.webp"
  },
  {
    "title": "Airplane!",
    "year": 1980,
    "director": "Jim Abrahams",
    "genre": "Comedy",
    "artworkUrl": "/posters/9adf82d694d9f182.webp"
  },
  {
    "title": "Saw III",
    "year": 2006,
    "director": "Darren Lynn Bousman",
    "genre": "Horror",
    "artworkUrl": "/posters/fbeeade96a43104e.webp"
  },
  {
    "title": "It's a Wonderful Life",
    "year": 1946,
    "director": "Frank Capra",
    "genre": "Drama",
    "artworkUrl": "/posters/21d5e6fbb0b5d4db.webp"
  },
  {
    "title": "Road to Perdition",
    "year": 2002,
    "director": "Sam Mendes",
    "genre": "Thriller",
    "artworkUrl": "/posters/fa3e2f54a73bd203.webp"
  },
  {
    "title": "Cube",
    "year": 1997,
    "director": "Vincenzo Natali",
    "genre": "Thriller",
    "artworkUrl": "/posters/f67be6ad7bf0b801.webp"
  },
  {
    "title": "The Village",
    "year": 2004,
    "director": "M. Night Shyamalan",
    "genre": "Drama",
    "artworkUrl": "/posters/cc2f225bed9df845.webp"
  },
  {
    "title": "The Lovely Bones",
    "year": 2009,
    "director": "Peter Jackson",
    "genre": "Fantasy",
    "artworkUrl": "/posters/0208c31a9744019d.webp"
  },
  {
    "title": "Vanilla Sky",
    "year": 2001,
    "director": "Cameron Crowe",
    "genre": "Drama",
    "artworkUrl": "/posters/ddfd326a58aaaddd.webp"
  },
  {
    "title": "American Ultra",
    "year": 2015,
    "director": "Nima Nourizadeh",
    "genre": "Comedy",
    "artworkUrl": "/posters/42dc81ad642f3073.webp"
  },
  {
    "title": "Money Monster",
    "year": 2016,
    "director": "Jodie Foster",
    "genre": "Thriller",
    "artworkUrl": "/posters/8b1c25601e3fa888.webp"
  },
  {
    "title": "Upside Down",
    "year": 2012,
    "director": "Juan Diego Solanas",
    "genre": "Romance",
    "artworkUrl": "/posters/1f53c6f8f9967c67.webp"
  },
  {
    "title": "Turbo",
    "year": 2013,
    "director": "David Soren",
    "genre": "Animation",
    "artworkUrl": "/posters/cdabdb0315bacb41.webp"
  },
  {
    "title": "Silent Hill",
    "year": 2006,
    "director": "Christophe Gans",
    "genre": "Horror",
    "artworkUrl": "/posters/8317a9b376a53ebd.webp"
  },
  {
    "title": "Step Up",
    "year": 2006,
    "director": "Anne Fletcher",
    "genre": "Music",
    "artworkUrl": "/posters/1faaa3e7d9ec3ff5.webp"
  },
  {
    "title": "Little Fockers",
    "year": 2010,
    "director": "Paul Weitz",
    "genre": "Comedy",
    "artworkUrl": "/posters/63868bd0f8bafd74.webp"
  },
  {
    "title": "Unfriended",
    "year": 2015,
    "director": "Levan Gabriadze",
    "genre": "Horror",
    "artworkUrl": "/posters/9ae50461b9431c79.webp"
  },
  {
    "title": "The Blair Witch Project",
    "year": 1999,
    "director": "Daniel Myrick",
    "genre": "Horror",
    "artworkUrl": "/posters/c3c30461f798ab22.webp"
  },
  {
    "title": "Identity",
    "year": 2003,
    "director": "James Mangold",
    "genre": "Mystery",
    "artworkUrl": "/posters/089e36e5b97d8e94.webp"
  },
  {
    "title": "I Origins",
    "year": 2014,
    "director": "Mike Cahill",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/1efcd2b08f1da9bd.webp"
  },
  {
    "title": "Dracula",
    "year": 1992,
    "director": "Francis Ford Coppola",
    "genre": "Romance",
    "artworkUrl": "/posters/79f63cd81df4004b.webp"
  },
  {
    "title": "Phone Booth",
    "year": 2002,
    "director": "Joel Schumacher",
    "genre": "Thriller",
    "artworkUrl": "/posters/477850c5d74f23f1.webp"
  },
  {
    "title": "Misery",
    "year": 1990,
    "director": "Rob Reiner",
    "genre": "Drama",
    "artworkUrl": "/posters/17221efa75aaeb4c.webp"
  },
  {
    "title": "Dances with Wolves",
    "year": 1990,
    "director": "Kevin Costner",
    "genre": "Adventure",
    "artworkUrl": "/posters/a3b63aded28003aa.webp"
  },
  {
    "title": "Step Brothers",
    "year": 2008,
    "director": "Adam McKay",
    "genre": "Comedy",
    "artworkUrl": "/posters/b68093560a003b37.webp"
  },
  {
    "title": "Babel",
    "year": 2006,
    "director": "Alejandro González Iñárritu",
    "genre": "Drama",
    "artworkUrl": "/posters/68bbf516885507f8.webp"
  },
  {
    "title": "The Longest Ride",
    "year": 2015,
    "director": "George Tillman, Jr.",
    "genre": "Drama",
    "artworkUrl": "/posters/d4c70c8105c01908.webp"
  },
  {
    "title": "Breakfast at Tiffany's",
    "year": 1961,
    "director": "Blake Edwards",
    "genre": "Comedy",
    "artworkUrl": "/posters/bbe08118d84e7e5f.webp"
  },
  {
    "title": "Mud",
    "year": 2013,
    "director": "Jeff Nichols",
    "genre": "Drama",
    "artworkUrl": "/posters/14c5bc0ffd4339d3.webp"
  },
  {
    "title": "Oculus",
    "year": 2013,
    "director": "Mike Flanagan",
    "genre": "Horror",
    "artworkUrl": "/posters/e63ba5dbbd8c2ce8.webp"
  },
  {
    "title": "Rush Hour 2",
    "year": 2001,
    "director": "Brett Ratner",
    "genre": "Action",
    "artworkUrl": "/posters/727c3c015d363346.webp"
  },
  {
    "title": "Mortdecai",
    "year": 2015,
    "director": "David Koepp",
    "genre": "Comedy",
    "artworkUrl": "/posters/81631053b5dd0f45.webp"
  },
  {
    "title": "The Gift",
    "year": 2015,
    "director": "Joel Edgerton",
    "genre": "Thriller",
    "artworkUrl": "/posters/c99b64362e73b207.webp"
  },
  {
    "title": "Transporter 2",
    "year": 2005,
    "director": "Louis Leterrier",
    "genre": "Action",
    "artworkUrl": "/posters/a726003fc85b305e.webp"
  },
  {
    "title": "Godzilla",
    "year": 1998,
    "director": "Roland Emmerich",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/b621677f9236b990.webp"
  },
  {
    "title": "Atonement",
    "year": 2007,
    "director": "Joe Wright",
    "genre": "Drama",
    "artworkUrl": "/posters/ee1d736643aeac37.webp"
  },
  {
    "title": "Rings",
    "year": 2017,
    "director": "F. Javier Gutiérrez",
    "genre": "Horror",
    "artworkUrl": "/posters/8c2116e914e30e4d.webp"
  },
  {
    "title": "The Spectacular Now",
    "year": 2013,
    "director": "James Ponsoldt",
    "genre": "Comedy",
    "artworkUrl": "/posters/0da649dc58a62a91.webp"
  },
  {
    "title": "Get Smart",
    "year": 2008,
    "director": "Peter Segal",
    "genre": "Action",
    "artworkUrl": "/posters/c7bae0e8f96b576d.webp"
  },
  {
    "title": "You Don't Mess with the Zohan",
    "year": 2008,
    "director": "Dennis Dugan",
    "genre": "Comedy",
    "artworkUrl": "/posters/dbb7624c1d85c091.webp"
  },
  {
    "title": "Halloween",
    "year": 1978,
    "director": "John Carpenter",
    "genre": "Horror",
    "artworkUrl": "/posters/6d5cb8eb7c31c7d6.webp"
  },
  {
    "title": "Lethal Weapon 2",
    "year": 1989,
    "director": "Richard Donner",
    "genre": "Action",
    "artworkUrl": "/posters/0ee37179c9fbcc40.webp"
  },
  {
    "title": "The Mechanic",
    "year": 2011,
    "director": "Simon West",
    "genre": "Action",
    "artworkUrl": "/posters/b40f5018e65b044f.webp"
  },
  {
    "title": "The Princess Diaries",
    "year": 2001,
    "director": "Garry Marshall",
    "genre": "Comedy",
    "artworkUrl": "/posters/18d63583c279e3c0.webp"
  },
  {
    "title": "North by Northwest",
    "year": 1959,
    "director": "Alfred Hitchcock",
    "genre": "Mystery",
    "artworkUrl": "/posters/0d35ab64b2dca980.webp"
  },
  {
    "title": "Magic Mike",
    "year": 2012,
    "director": "Steven Soderbergh",
    "genre": "Drama",
    "artworkUrl": "/posters/673707b03e5bd22f.webp"
  },
  {
    "title": "A Walk to Remember",
    "year": 2002,
    "director": "Adam Shankman",
    "genre": "Drama",
    "artworkUrl": "/posters/43240609d6d7fdc7.webp"
  },
  {
    "title": "The Day the Earth Stood Still",
    "year": 2008,
    "director": "Scott Derrickson",
    "genre": "Drama",
    "artworkUrl": "/posters/997127d1593d0b50.webp"
  },
  {
    "title": "Lawless",
    "year": 2012,
    "director": "John Hillcoat",
    "genre": "Crime",
    "artworkUrl": "/posters/504cc19ef42e3827.webp"
  },
  {
    "title": "Trolls",
    "year": 2016,
    "director": "Mike Mitchell",
    "genre": "Adventure",
    "artworkUrl": "/posters/68115dc5901bfee0.webp"
  },
  {
    "title": "The Man in the Iron Mask",
    "year": 1998,
    "director": "Randall Wallace",
    "genre": "Action",
    "artworkUrl": "/posters/54372f914a637488.webp"
  },
  {
    "title": "The Family",
    "year": 2013,
    "director": "Luc Besson",
    "genre": "Crime",
    "artworkUrl": "/posters/fed1841a2482ae82.webp"
  },
  {
    "title": "Vicky Cristina Barcelona",
    "year": 2008,
    "director": "Woody Allen",
    "genre": "Drama",
    "artworkUrl": "/posters/5213e8c1972c7cd8.webp"
  },
  {
    "title": "Journey 2: The Mysterious Island",
    "year": 2012,
    "director": "Brad Peyton",
    "genre": "Adventure",
    "artworkUrl": "/posters/dc66652462f32aad.webp"
  },
  {
    "title": "High School Musical",
    "year": 2006,
    "director": "Kenny Ortega",
    "genre": "Comedy",
    "artworkUrl": "/posters/91b71458e9afcc36.webp"
  },
  {
    "title": "The Lorax",
    "year": 2012,
    "director": "Kyle Balda",
    "genre": "Animation",
    "artworkUrl": "/posters/1700fbe6b31ecbf8.webp"
  },
  {
    "title": "The Angry Birds Movie",
    "year": 2016,
    "director": "Fergal Reilly",
    "genre": "Family",
    "artworkUrl": "/posters/07bf0ee111fbdead.webp"
  },
  {
    "title": "Final Destination 2",
    "year": 2003,
    "director": "David R. Ellis",
    "genre": "Horror",
    "artworkUrl": "/posters/4fb3b0c560860188.webp"
  },
  {
    "title": "Casper",
    "year": 1995,
    "director": "Brad Silberling",
    "genre": "Fantasy",
    "artworkUrl": "/posters/167d729c88afdc02.webp"
  },
  {
    "title": "The Number 23",
    "year": 2007,
    "director": "Joel Schumacher",
    "genre": "Thriller",
    "artworkUrl": "/posters/48f23eaa89860fbb.webp"
  },
  {
    "title": "Annie Hall",
    "year": 1977,
    "director": "Woody Allen",
    "genre": "Comedy",
    "artworkUrl": "/posters/d43e9d73c5b47627.webp"
  },
  {
    "title": "Valentine's Day",
    "year": 2010,
    "director": "Garry Marshall",
    "genre": "Comedy",
    "artworkUrl": "/posters/5774e91095cf3ad3.webp"
  },
  {
    "title": "Superman",
    "year": 1978,
    "director": "Richard Donner",
    "genre": "Action",
    "artworkUrl": "/posters/e4e171dbbec28b08.webp"
  },
  {
    "title": "Wild Wild West",
    "year": 1999,
    "director": "Barry Sonnenfeld",
    "genre": "Action",
    "artworkUrl": "/posters/ed578c84b8b6c464.webp"
  },
  {
    "title": "Dawn of the Dead",
    "year": 2004,
    "director": "Zack Snyder",
    "genre": "Fantasy",
    "artworkUrl": "/posters/41cc349cc8ff4549.webp"
  },
  {
    "title": "Disturbia",
    "year": 2007,
    "director": "D.J. Caruso",
    "genre": "Thriller",
    "artworkUrl": "/posters/2f10573befb50cbc.webp"
  },
  {
    "title": "Eagle Eye",
    "year": 2008,
    "director": "D.J. Caruso",
    "genre": "Mystery",
    "artworkUrl": "/posters/38427e67a6cb66bc.webp"
  },
  {
    "title": "Austin Powers: The Spy Who Shagged Me",
    "year": 1999,
    "director": "Jay Roach",
    "genre": "Adventure",
    "artworkUrl": "/posters/9b45259ef41ebda8.webp"
  },
  {
    "title": "The Lion King 2: Simba's Pride",
    "year": 1998,
    "director": "Darrell Rooney",
    "genre": "Animation",
    "artworkUrl": "/posters/a932d7f5de85405f.webp"
  },
  {
    "title": "Gone Baby Gone",
    "year": 2007,
    "director": "Ben Affleck",
    "genre": "Crime",
    "artworkUrl": "/posters/2fcbdf758643531c.webp"
  },
  {
    "title": "The Boy Next Door",
    "year": 2015,
    "director": "Rob Cohen",
    "genre": "Thriller",
    "artworkUrl": "/posters/87a8ed8f5813307d.webp"
  },
  {
    "title": "Austin Powers: International Man of Mystery",
    "year": 1997,
    "director": "Jay Roach",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/4d3d344e1fc5f285.webp"
  },
  {
    "title": "The NeverEnding Story",
    "year": 1984,
    "director": "Wolfgang Petersen",
    "genre": "Drama",
    "artworkUrl": "/posters/4b3c4c83d19f41b3.webp"
  },
  {
    "title": "The Wrestler",
    "year": 2008,
    "director": "Darren Aronofsky",
    "genre": "Drama",
    "artworkUrl": "/posters/fc7e042e40eced49.webp"
  },
  {
    "title": "The Descent",
    "year": 2005,
    "director": "Neil Marshall",
    "genre": "Adventure",
    "artworkUrl": "/posters/663a6702c9f1cf29.webp"
  },
  {
    "title": "Blended",
    "year": 2014,
    "director": "Frank Coraci",
    "genre": "Comedy",
    "artworkUrl": "/posters/7ad1d1a15b8d114d.webp"
  },
  {
    "title": "Johnny English Reborn",
    "year": 2011,
    "director": "Oliver Parker",
    "genre": "Crime",
    "artworkUrl": "/posters/028fbb55e4189e73.webp"
  },
  {
    "title": "The BFG",
    "year": 2016,
    "director": "Steven Spielberg",
    "genre": "Adventure",
    "artworkUrl": "/posters/937f89986a03f7b0.webp"
  },
  {
    "title": "Enemy at the Gates",
    "year": 2001,
    "director": "Jean-Jacques Annaud",
    "genre": "War",
    "artworkUrl": "/posters/622f73587153e295.webp"
  },
  {
    "title": "A Monster Calls",
    "year": 2016,
    "director": "Juan Antonio Bayona",
    "genre": "Drama",
    "artworkUrl": "/posters/0617ec7d5202cc0f.webp"
  },
  {
    "title": "Big",
    "year": 1988,
    "director": "Penny Marshall",
    "genre": "Fantasy",
    "artworkUrl": "/posters/19662fa9d9b8d2e5.webp"
  },
  {
    "title": "Goosebumps",
    "year": 2015,
    "director": "Rob Letterman",
    "genre": "Adventure",
    "artworkUrl": "/posters/770b9eb665423623.webp"
  },
  {
    "title": "What Women Want",
    "year": 2000,
    "director": "Nancy Meyers",
    "genre": "Comedy",
    "artworkUrl": "/posters/17889ab56d5e9be8.webp"
  },
  {
    "title": "The Naked Gun: From the Files of Police Squad!",
    "year": 1988,
    "director": "David Zucker",
    "genre": "Comedy",
    "artworkUrl": "/posters/0f47e5f0bacf56ef.webp"
  },
  {
    "title": "The Girl with the Dragon Tattoo",
    "year": 2009,
    "director": "Niels Arden Oplev",
    "genre": "Drama",
    "artworkUrl": "/posters/1e2a306b0dde13b8.webp"
  },
  {
    "title": "That Awkward Moment",
    "year": 2014,
    "director": "Tom Gormican",
    "genre": "Comedy",
    "artworkUrl": "/posters/b892202299021616.webp"
  },
  {
    "title": "Philadelphia",
    "year": 1993,
    "director": "Jonathan Demme",
    "genre": "Drama",
    "artworkUrl": "/posters/a6b7113f73623a53.webp"
  },
  {
    "title": "Scary Movie 2",
    "year": 2001,
    "director": "Keenen Ivory Wayans",
    "genre": "Comedy",
    "artworkUrl": "/posters/4ad2a898e2f3036a.webp"
  },
  {
    "title": "Demolition Man",
    "year": 1993,
    "director": "Marco Brambilla",
    "genre": "Crime",
    "artworkUrl": "/posters/e8a882eedd51a5d1.webp"
  },
  {
    "title": "Waterworld",
    "year": 1995,
    "director": "Kevin Reynolds",
    "genre": "Adventure",
    "artworkUrl": "/posters/1d60985b2aab411e.webp"
  },
  {
    "title": "Beautiful Creatures",
    "year": 2013,
    "director": "Richard LaGravenese",
    "genre": "Fantasy",
    "artworkUrl": "/posters/8934e0d5d1d270be.webp"
  },
  {
    "title": "War Horse",
    "year": 2011,
    "director": "Steven Spielberg",
    "genre": "Drama",
    "artworkUrl": "/posters/d4a28e6a6f70dfcc.webp"
  },
  {
    "title": "The Circle",
    "year": 2017,
    "director": "James Ponsoldt",
    "genre": "Drama",
    "artworkUrl": "/posters/1d2c8f93e5e073de.webp"
  },
  {
    "title": "Carol",
    "year": 2015,
    "director": "Todd Haynes",
    "genre": "Romance",
    "artworkUrl": "/posters/d58bfe245f69006d.webp"
  },
  {
    "title": "27 Dresses",
    "year": 2008,
    "director": "Anne Fletcher",
    "genre": "Comedy",
    "artworkUrl": "/posters/f4410ea443ddcdc1.webp"
  },
  {
    "title": "P.S. I Love You",
    "year": 2007,
    "director": "Richard LaGravenese",
    "genre": "Drama",
    "artworkUrl": "/posters/2d1ac5eafe7e9b17.webp"
  },
  {
    "title": "DodgeBall: A True Underdog Story",
    "year": 2004,
    "director": "Rawson Marshall Thurber",
    "genre": "Comedy",
    "artworkUrl": "/posters/b8b35bb780cc7b53.webp"
  },
  {
    "title": "Rambo",
    "year": 2008,
    "director": "Sylvester Stallone",
    "genre": "Action",
    "artworkUrl": "/posters/2d5badeeab1a94d9.webp"
  },
  {
    "title": "Elf",
    "year": 2003,
    "director": "Jon Favreau",
    "genre": "Comedy",
    "artworkUrl": "/posters/5829131d98d97f20.webp"
  },
  {
    "title": "Secret Window",
    "year": 2004,
    "director": "David Koepp",
    "genre": "Thriller",
    "artworkUrl": "/posters/4b7296932c62e8a1.webp"
  },
  {
    "title": "One Day",
    "year": 2011,
    "director": "Lone Scherfig",
    "genre": "Drama",
    "artworkUrl": "/posters/3f32b4876f5b0b64.webp"
  },
  {
    "title": "Ouija",
    "year": 2014,
    "director": "Stiles White",
    "genre": "Horror",
    "artworkUrl": "/posters/06c67842362dfc30.webp"
  },
  {
    "title": "Goldfinger",
    "year": 1964,
    "director": "Guy Hamilton",
    "genre": "Adventure",
    "artworkUrl": "/posters/a8c0cc2dcb86713b.webp"
  },
  {
    "title": "The Ugly Truth",
    "year": 2009,
    "director": "Robert Luketic",
    "genre": "Comedy",
    "artworkUrl": "/posters/a9f473d074ebe7ca.webp"
  },
  {
    "title": "Insidious: Chapter 3",
    "year": 2015,
    "director": "Leigh Whannell",
    "genre": "Drama",
    "artworkUrl": "/posters/badc6a917969e183.webp"
  },
  {
    "title": "Final Destination 3",
    "year": 2006,
    "director": "James Wong",
    "genre": "Horror",
    "artworkUrl": "/posters/94f80f845d15d258.webp"
  },
  {
    "title": "Bicentennial Man",
    "year": 1999,
    "director": "Chris Columbus",
    "genre": "Comedy",
    "artworkUrl": "/posters/5c8267b5d361a6d5.webp"
  },
  {
    "title": "Stuart Little",
    "year": 1999,
    "director": "Rob Minkoff",
    "genre": "Animation",
    "artworkUrl": "/posters/183d55adf5fb62a7.webp"
  },
  {
    "title": "Austin Powers in Goldmember",
    "year": 2002,
    "director": "Jay Roach",
    "genre": "Comedy",
    "artworkUrl": "/posters/b86fd93fc992880d.webp"
  },
  {
    "title": "Rio 2",
    "year": 2014,
    "director": "Carlos Saldanha",
    "genre": "Animation",
    "artworkUrl": "/posters/baf63a50942fde8f.webp"
  },
  {
    "title": "Gone with the Wind",
    "year": 1939,
    "director": "Victor Fleming",
    "genre": "Drama",
    "artworkUrl": "/posters/58b85f1e73888fe1.webp"
  },
  {
    "title": "Drag Me to Hell",
    "year": 2009,
    "director": "Sam Raimi",
    "genre": "Horror",
    "artworkUrl": "/posters/a2ec0d78147e15c9.webp"
  },
  {
    "title": "Legend",
    "year": 2015,
    "director": "Brian Helgeland",
    "genre": "Crime",
    "artworkUrl": "/posters/37b4a45da5bbe2dd.webp"
  },
  {
    "title": "Battle Royale",
    "year": 2000,
    "director": "Kinji Fukasaku",
    "genre": "Drama",
    "artworkUrl": "/posters/8407a6320b579c04.webp"
  },
  {
    "title": "Eragon",
    "year": 2006,
    "director": "Stefen Fangmeier",
    "genre": "Fantasy",
    "artworkUrl": "/posters/c6c4440715b81bbf.webp"
  },
  {
    "title": "For a Few Dollars More",
    "year": 1965,
    "director": "Sergio Leone",
    "genre": "Western",
    "artworkUrl": "/posters/fa368d8d6df4928c.webp"
  },
  {
    "title": "He's Just Not That Into You",
    "year": 2009,
    "director": "Ken Kwapis",
    "genre": "Comedy",
    "artworkUrl": "/posters/c02b67b719219779.webp"
  },
  {
    "title": "Miss Congeniality",
    "year": 2000,
    "director": "Donald Petrie",
    "genre": "Comedy",
    "artworkUrl": "/posters/bd69cdad7239dad4.webp"
  },
  {
    "title": "Abduction",
    "year": 2011,
    "director": "John Singleton",
    "genre": "Thriller",
    "artworkUrl": "/posters/c2213cbd4d606215.webp"
  },
  {
    "title": "Beverly Hills Cop",
    "year": 1984,
    "director": "Martin Brest",
    "genre": "Action",
    "artworkUrl": "/posters/435f58893148fc1c.webp"
  },
  {
    "title": "Before Sunrise",
    "year": 1995,
    "director": "Richard Linklater",
    "genre": "Drama",
    "artworkUrl": "/posters/73c9c34de10ec25e.webp"
  },
  {
    "title": "Rocky IV",
    "year": 1985,
    "director": "Sylvester Stallone",
    "genre": "Drama",
    "artworkUrl": "/posters/a6a3ab18aec6c548.webp"
  },
  {
    "title": "Teenage Mutant Ninja Turtles: Out of the Shadows",
    "year": 2016,
    "director": "Dave Green",
    "genre": "Fantasy",
    "artworkUrl": "/posters/3c4df4469e3bf464.webp"
  },
  {
    "title": "Hitman",
    "year": 2007,
    "director": "Xavier Gens",
    "genre": "Action",
    "artworkUrl": "/posters/79769b72f2f4ab91.webp"
  },
  {
    "title": "Mad Max 2: The Road Warrior",
    "year": 1981,
    "director": "George Miller",
    "genre": "Adventure",
    "artworkUrl": "/posters/6c866fcd71712883.webp"
  },
  {
    "title": "The Lucky One",
    "year": 2012,
    "director": "Scott Hicks",
    "genre": "Drama",
    "artworkUrl": "/posters/cab49b84b670d474.webp"
  },
  {
    "title": "The Crow",
    "year": 1994,
    "director": "Alex Proyas",
    "genre": "Fantasy",
    "artworkUrl": "/posters/f3a4a247e5d009f7.webp"
  },
  {
    "title": "Treasure Planet",
    "year": 2002,
    "director": "Ron Clements",
    "genre": "Adventure",
    "artworkUrl": "/posters/a5cce57d2dbe8831.webp"
  },
  {
    "title": "Remember Me",
    "year": 2010,
    "director": "Allen Coulter",
    "genre": "Drama",
    "artworkUrl": "/posters/49b22020d2091a16.webp"
  },
  {
    "title": "Seventh Son",
    "year": 2014,
    "director": "Sergei Bodrov",
    "genre": "Adventure",
    "artworkUrl": "/posters/7c97227e4ccc08fb.webp"
  },
  {
    "title": "Chocolat",
    "year": 2000,
    "director": "Lasse Hallström",
    "genre": "Comedy",
    "artworkUrl": "/posters/98b9a55ada706f90.webp"
  },
  {
    "title": "Pan",
    "year": 2015,
    "director": "Joe Wright",
    "genre": "Adventure",
    "artworkUrl": "/posters/c81854ffb97cdd8d.webp"
  },
  {
    "title": "Carrie",
    "year": 1976,
    "director": "Brian De Palma",
    "genre": "Horror",
    "artworkUrl": "/posters/a0c898e730689748.webp"
  },
  {
    "title": "Trance",
    "year": 2013,
    "director": "Danny Boyle",
    "genre": "Thriller",
    "artworkUrl": "/posters/0b282125915a7faf.webp"
  },
  {
    "title": "When Harry Met Sally...",
    "year": 1989,
    "director": "Rob Reiner",
    "genre": "Comedy",
    "artworkUrl": "/posters/5281f5ac20e197a7.webp"
  },
  {
    "title": "Chicken Little",
    "year": 2005,
    "director": "Mark Dindal",
    "genre": "Animation",
    "artworkUrl": "/posters/ce0c054194d0092f.webp"
  },
  {
    "title": "Burnt",
    "year": 2015,
    "director": "John Wells",
    "genre": "Drama",
    "artworkUrl": "/posters/1d7a0227428cf30b.webp"
  },
  {
    "title": "Bridget Jones's Baby",
    "year": 2016,
    "director": "Sharon Maguire",
    "genre": "Comedy",
    "artworkUrl": "/posters/cc61633a9d361f04.webp"
  },
  {
    "title": "The Hunt for Red October",
    "year": 1990,
    "director": "John McTiernan",
    "genre": "Action",
    "artworkUrl": "/posters/cf5f27c87f9d5704.webp"
  },
  {
    "title": "The Taking of Pelham 1 2 3",
    "year": 2009,
    "director": "Tony Scott",
    "genre": "Thriller",
    "artworkUrl": "/posters/8aabcbab3aee76fd.webp"
  },
  {
    "title": "The Happening",
    "year": 2008,
    "director": "M. Night Shyamalan",
    "genre": "Thriller",
    "artworkUrl": "/posters/720a5c808903b1fd.webp"
  },
  {
    "title": "Twister",
    "year": 1996,
    "director": "Jan de Bont",
    "genre": "Action",
    "artworkUrl": "/posters/c04068fd36103333.webp"
  },
  {
    "title": "The Sound of Music",
    "year": 1965,
    "director": "Robert Wise",
    "genre": "Drama",
    "artworkUrl": "/posters/54477dfb63d6de6b.webp"
  },
  {
    "title": "Foxcatcher",
    "year": 2014,
    "director": "Bennett Miller",
    "genre": "Drama",
    "artworkUrl": "/posters/71a571a6a7883898.webp"
  },
  {
    "title": "13 Hours: The Secret Soldiers of Benghazi",
    "year": 2016,
    "director": "Michael Bay",
    "genre": "Action",
    "artworkUrl": "/posters/bbe50d36e2d276f1.webp"
  },
  {
    "title": "Me and Earl and the Dying Girl",
    "year": 2015,
    "director": "Alfonso Gomez-Rejon",
    "genre": "Comedy",
    "artworkUrl": "/posters/d1f9c05f30d853b4.webp"
  },
  {
    "title": "Wild",
    "year": 2014,
    "director": "Jean-Marc Vallée",
    "genre": "Drama",
    "artworkUrl": "/posters/afa84c4a7b402379.webp"
  },
  {
    "title": "Get Hard",
    "year": 2015,
    "director": "Etan Cohen",
    "genre": "Comedy",
    "artworkUrl": "/posters/bf6c7995280dc9e4.webp"
  },
  {
    "title": "The Birds",
    "year": 1963,
    "director": "Alfred Hitchcock",
    "genre": "Horror",
    "artworkUrl": "/posters/d6f9011b295445f4.webp"
  },
  {
    "title": "The Last Song",
    "year": 2010,
    "director": "Julie Anne Robinson",
    "genre": "Drama",
    "artworkUrl": "/posters/a644305ea4c881b0.webp"
  },
  {
    "title": "Planet of the Apes",
    "year": 1968,
    "director": "Franklin J. Schaffner",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/2347bdad96f8a539.webp"
  },
  {
    "title": "Red Riding Hood",
    "year": 2011,
    "director": "Catherine Hardwicke",
    "genre": "Fantasy",
    "artworkUrl": "/posters/c7d6c23efa77f0e1.webp"
  },
  {
    "title": "Alexander",
    "year": 2004,
    "director": "Oliver Stone",
    "genre": "War",
    "artworkUrl": "/posters/b4d417731dcea64f.webp"
  },
  {
    "title": "Me, Myself & Irene",
    "year": 2000,
    "director": "Bobby Farrelly",
    "genre": "Comedy",
    "artworkUrl": "/posters/782d4c7703cf21d5.webp"
  },
  {
    "title": "The Descendants",
    "year": 2011,
    "director": "Alexander Payne",
    "genre": "Comedy",
    "artworkUrl": "/posters/80550979cd9152cc.webp"
  },
  {
    "title": "[REC]",
    "year": 2007,
    "director": "Jaume Balagueró",
    "genre": "Horror",
    "artworkUrl": "/posters/557846591ee26380.webp"
  },
  {
    "title": "Dr. No",
    "year": 1962,
    "director": "Terence Young",
    "genre": "Adventure",
    "artworkUrl": "/posters/5f4fbca44ce07e02.webp"
  },
  {
    "title": "Ponyo",
    "year": 2008,
    "director": "Hayao Miyazaki",
    "genre": "Animation",
    "artworkUrl": "/posters/c885042179d0c5df.webp"
  },
  {
    "title": "Project Almanac",
    "year": 2015,
    "director": "Dean Israelite",
    "genre": "Sci-Fi",
    "artworkUrl": "/posters/bf88e90c1527c91a.webp"
  },
  {
    "title": "The Edge of Seventeen",
    "year": 2016,
    "director": "Kelly Fremon Craig",
    "genre": "Comedy",
    "artworkUrl": "/posters/3d315c9f20333f61.webp"
  },
  {
    "title": "Frankenweenie",
    "year": 2012,
    "director": "Tim Burton",
    "genre": "Animation",
    "artworkUrl": "/posters/5856104d2d265184.webp"
  },
  {
    "title": "What Happens in Vegas",
    "year": 2008,
    "director": "Tom Vaughan",
    "genre": "Comedy",
    "artworkUrl": "/posters/c69da6b2e18865e2.webp"
  },
  {
    "title": "Rocky II",
    "year": 1979,
    "director": "Sylvester Stallone",
    "genre": "Drama",
    "artworkUrl": "/posters/d228f32249901d0d.webp"
  },
  {
    "title": "Scary Movie 3",
    "year": 2003,
    "director": "David Zucker",
    "genre": "Comedy",
    "artworkUrl": "/posters/320e957e4db0dee9.webp"
  },
  {
    "title": "As Good as It Gets",
    "year": 1997,
    "director": "James L. Brooks",
    "genre": "Comedy",
    "artworkUrl": "/posters/6f55848e08ada0e2.webp"
  },
  {
    "title": "Swordfish",
    "year": 2001,
    "director": "Dominic Sena",
    "genre": "Action",
    "artworkUrl": "/posters/951e0d9f05cf331d.webp"
  },
  {
    "title": "The Hunt",
    "year": 2012,
    "director": "Thomas Vinterberg",
    "genre": "Drama",
    "artworkUrl": "/posters/60a30c47ec56ad9c.webp"
  },
  {
    "title": "The Three Musketeers",
    "year": 2011,
    "director": "Paul W.S. Anderson",
    "genre": "Adventure",
    "artworkUrl": "/posters/65a0a80b390a77eb.webp"
  },
  {
    "title": "Tower Heist",
    "year": 2011,
    "director": "Brett Ratner",
    "genre": "Action",
    "artworkUrl": "/posters/ecad86ddc8c1354e.webp"
  },
  {
    "title": "Coming to America",
    "year": 1988,
    "director": "John Landis",
    "genre": "Comedy",
    "artworkUrl": "/posters/133e335ac1ccf573.webp"
  },
  {
    "title": "What's Eating Gilbert Grape",
    "year": 1993,
    "director": "Lasse Hallström",
    "genre": "Romance",
    "artworkUrl": "/posters/54c6ddba48c2f35f.webp"
  },
  {
    "title": "The Deer Hunter",
    "year": 1978,
    "director": "Michael Cimino",
    "genre": "Drama",
    "artworkUrl": "/posters/b672fc6f6989aaeb.webp"
  },
  {
    "title": "21 Grams",
    "year": 2003,
    "director": "Alejandro González Iñárritu",
    "genre": "Drama",
    "artworkUrl": "/posters/525041082a7bfa84.webp"
  },
  {
    "title": "Stargate",
    "year": 1994,
    "director": "Roland Emmerich",
    "genre": "Action",
    "artworkUrl": "/posters/a62972d38f6a8f41.webp"
  },
  {
    "title": "Jerry Maguire",
    "year": 1996,
    "director": "Cameron Crowe",
    "genre": "Comedy",
    "artworkUrl": "/posters/b85e94037bd04c61.webp"
  },
  {
    "title": "Tomorrow Never Dies",
    "year": 1997,
    "director": "Roger Spottiswoode",
    "genre": "Adventure",
    "artworkUrl": "/posters/a551bc0ff39e39dd.webp"
  },
  {
    "title": "Anchorman 2: The Legend Continues",
    "year": 2013,
    "director": "Adam McKay",
    "genre": "Comedy",
    "artworkUrl": "/posters/0c2e6444bd0506d6.webp"
  },
  {
    "title": "Happy Gilmore",
    "year": 1996,
    "director": "Dennis Dugan",
    "genre": "Comedy",
    "artworkUrl": "/posters/95850d3d679145e4.webp"
  },
  {
    "title": "Rambo: First Blood Part II",
    "year": 1985,
    "director": "George P. Cosmatos",
    "genre": "Action",
    "artworkUrl": "/posters/da679f47de65c1a0.webp"
  },
  {
    "title": "Rambo III",
    "year": 1988,
    "director": "Peter MacDonald",
    "genre": "Action",
    "artworkUrl": "/posters/4b5f50b82476f087.webp"
  },
  {
    "title": "The Naked Gun 2½: The Smell of Fear",
    "year": 1991,
    "director": "David Zucker",
    "genre": "Comedy",
    "artworkUrl": "/posters/2c6c24cc1eb3c6dd.webp"
  },
  {
    "title": "Enter the Dragon",
    "year": 1973,
    "director": "Robert Clouse",
    "genre": "Action",
    "artworkUrl": "/posters/f9cbae60e5386a67.webp"
  },
  {
    "title": "The Secret Life of Walter Mitty",
    "year": 1947,
    "director": "Norman Z. McLeod",
    "genre": "Comedy",
    "artworkUrl": "/posters/5f835d4b59b0cecf.webp"
  },
  {
    "title": "Scarface",
    "year": 1932,
    "director": "Howard Hawks",
    "genre": "Action",
    "artworkUrl": "/posters/06b4c2c678953880.webp"
  },
  {
    "title": "The Revenant",
    "year": 2009,
    "director": "D. Kerry Prior",
    "genre": "Comedy",
    "artworkUrl": "/posters/79d0b4d78d4664e8.webp"
  },
  {
    "title": "Bohemian Rhapsody",
    "year": 2018,
    "director": "Bryan Singer",
    "genre": "Drama"
  },
  {
    "title": "Green Book",
    "year": 2018,
    "director": "Peter Farrelly",
    "genre": "Drama"
  },
  {
    "title": "Searching",
    "year": 2018,
    "director": "Aneesh Chaganty",
    "genre": "Thriller"
  },
  {
    "title": "Sorry to Bother You",
    "year": 2018,
    "director": "Boots Riley",
    "genre": "Comedy"
  },
  {
    "title": "First Man",
    "year": 2018,
    "director": "Damien Chazelle",
    "genre": "Drama"
  },
  {
    "title": "BlacKkKlansman",
    "year": 2018,
    "director": "Spike Lee",
    "genre": "Crime"
  },
  {
    "title": "1917",
    "year": 2019,
    "director": "Sam Mendes",
    "genre": "War"
  },
  {
    "title": "Knives Out",
    "year": 2019,
    "director": "Rian Johnson",
    "genre": "Mystery"
  },
  {
    "title": "Ford v Ferrari",
    "year": 2019,
    "director": "James Mangold",
    "genre": "Drama"
  },
  {
    "title": "Jojo Rabbit",
    "year": 2019,
    "director": "Taika Waititi",
    "genre": "Comedy"
  },
  {
    "title": "Little Women",
    "year": 2019,
    "director": "Greta Gerwig",
    "genre": "Drama"
  },
  {
    "title": "Marriage Story",
    "year": 2019,
    "director": "Noah Baumbach",
    "genre": "Drama"
  },
  {
    "title": "Booksmart",
    "year": 2019,
    "director": "Olivia Wilde",
    "genre": "Comedy"
  },
  {
    "title": "The Irishman",
    "year": 2019,
    "director": "Martin Scorsese",
    "genre": "Crime"
  },
  {
    "title": "The Farewell",
    "year": 2019,
    "director": "Lulu Wang",
    "genre": "Drama"
  },
  {
    "title": "Rocketman",
    "year": 2019,
    "director": "Dexter Fletcher",
    "genre": "Musical"
  },
  {
    "title": "Doctor Sleep",
    "year": 2019,
    "director": "Mike Flanagan",
    "genre": "Horror"
  },
  {
    "title": "Ready or Not",
    "year": 2019,
    "director": "Matt Bettinelli-Olpin and Tyler Gillett",
    "genre": "Horror"
  },
  {
    "title": "John Wick: Chapter 3 – Parabellum",
    "year": 2019,
    "director": "Chad Stahelski",
    "genre": "Action"
  },
  {
    "title": "Rambo: Last Blood",
    "year": 2019,
    "director": "Adrian Grünberg",
    "genre": "Action"
  },
  {
    "title": "Sound of Metal",
    "year": 2020,
    "director": "Darius Marder",
    "genre": "Drama"
  },
  {
    "title": "The Father",
    "year": 2020,
    "director": "Florian Zeller",
    "genre": "Drama"
  },
  {
    "title": "Nomadland",
    "year": 2020,
    "director": "Chloé Zhao",
    "genre": "Drama"
  },
  {
    "title": "The Invisible Man",
    "year": 2020,
    "director": "Leigh Whannell",
    "genre": "Horror"
  },
  {
    "title": "Possessor",
    "year": 2020,
    "director": "Brandon Cronenberg",
    "genre": "Sci-Fi"
  },
  {
    "title": "No Time to Die",
    "year": 2021,
    "director": "Cary Joji Fukunaga",
    "genre": "Action"
  },
  {
    "title": "The Suicide Squad",
    "year": 2021,
    "director": "James Gunn",
    "genre": "Action"
  },
  {
    "title": "The French Dispatch",
    "year": 2021,
    "director": "Wes Anderson",
    "genre": "Comedy"
  },
  {
    "title": "The Power of the Dog",
    "year": 2021,
    "director": "Jane Campion",
    "genre": "Drama"
  },
  {
    "title": "CODA",
    "year": 2021,
    "director": "Sian Heder",
    "genre": "Drama"
  },
  {
    "title": "Belfast",
    "year": 2021,
    "director": "Kenneth Branagh",
    "genre": "Drama"
  },
  {
    "title": "Nightmare Alley",
    "year": 2021,
    "director": "Guillermo del Toro",
    "genre": "Thriller"
  },
  {
    "title": "The Last Duel",
    "year": 2021,
    "director": "Ridley Scott",
    "genre": "Drama"
  },
  {
    "title": "Pig",
    "year": 2021,
    "director": "Michael Sarnoski",
    "genre": "Drama"
  },
  {
    "title": "Titane",
    "year": 2021,
    "director": "Julia Ducournau",
    "genre": "Horror"
  },
  {
    "title": "Encanto",
    "year": 2021,
    "director": "Jared Bush and Byron Howard",
    "genre": "Animation"
  },
  {
    "title": "The Mitchells vs. the Machines",
    "year": 2021,
    "director": "Mike Rianda",
    "genre": "Animation"
  },
  {
    "title": "The Banshees of Inisherin",
    "year": 2022,
    "director": "Martin McDonagh",
    "genre": "Comedy"
  },
  {
    "title": "Nope",
    "year": 2022,
    "director": "Jordan Peele",
    "genre": "Horror"
  },
  {
    "title": "Marcel the Shell with Shoes On",
    "year": 2022,
    "director": "Dean Fleischer Camp",
    "genre": "Animation"
  },
  {
    "title": "All Quiet on the Western Front",
    "year": 2022,
    "director": "Edward Berger",
    "genre": "War"
  },
  {
    "title": "Glass Onion: A Knives Out Mystery",
    "year": 2022,
    "director": "Rian Johnson",
    "genre": "Mystery"
  },
  {
    "title": "The Fabelmans",
    "year": 2022,
    "director": "Steven Spielberg",
    "genre": "Drama"
  },
  {
    "title": "Tár",
    "year": 2022,
    "director": "Todd Field",
    "genre": "Drama"
  },
  {
    "title": "Guillermo del Toro's Pinocchio",
    "year": 2022,
    "director": "Guillermo del Toro and Mark Gustafson",
    "genre": "Animation"
  },
  {
    "title": "Barbarian",
    "year": 2022,
    "director": "Zach Cregger",
    "genre": "Horror"
  },
  {
    "title": "Pearl",
    "year": 2022,
    "director": "Ti West",
    "genre": "Horror"
  },
  {
    "title": "X",
    "year": 2022,
    "director": "Ti West",
    "genre": "Horror"
  },
  {
    "title": "Avatar: The Way of Water",
    "year": 2022,
    "director": "James Cameron",
    "genre": "Sci-Fi"
  },
  {
    "title": "Barbie",
    "year": 2023,
    "director": "Greta Gerwig",
    "genre": "Comedy"
  },
  {
    "title": "Killers of the Flower Moon",
    "year": 2023,
    "director": "Martin Scorsese",
    "genre": "Crime"
  },
  {
    "title": "Godzilla Minus One",
    "year": 2023,
    "director": "Takashi Yamazaki",
    "genre": "Sci-Fi"
  },
  {
    "title": "Spider-Man: Across the Spider-Verse",
    "year": 2023,
    "director": "Joaquim Dos Santos, Kemp Powers and Justin K. Thompson",
    "genre": "Animation"
  },
  {
    "title": "John Wick: Chapter 4",
    "year": 2023,
    "director": "Chad Stahelski",
    "genre": "Action"
  },
  {
    "title": "Mission: Impossible – Dead Reckoning Part One",
    "year": 2023,
    "director": "Christopher McQuarrie",
    "genre": "Action"
  },
  {
    "title": "The Killer",
    "year": 2023,
    "director": "David Fincher",
    "genre": "Thriller"
  },
  {
    "title": "Saltburn",
    "year": 2023,
    "director": "Emerald Fennell",
    "genre": "Drama"
  },
  {
    "title": "Talk to Me",
    "year": 2023,
    "director": "Danny Philippou and Michael Philippou",
    "genre": "Horror"
  },
  {
    "title": "Beau Is Afraid",
    "year": 2023,
    "director": "Ari Aster",
    "genre": "Horror"
  },
  {
    "title": "May December",
    "year": 2023,
    "director": "Todd Haynes",
    "genre": "Drama"
  },
  {
    "title": "The Iron Claw",
    "year": 2023,
    "director": "Sean Durkin",
    "genre": "Drama"
  },
  {
    "title": "BlackBerry",
    "year": 2023,
    "director": "Matt Johnson",
    "genre": "Comedy"
  },
  {
    "title": "Wonka",
    "year": 2023,
    "director": "Paul King",
    "genre": "Fantasy"
  },
  {
    "title": "Furiosa: A Mad Max Saga",
    "year": 2024,
    "director": "George Miller",
    "genre": "Action"
  },
  {
    "title": "The Substance",
    "year": 2024,
    "director": "Coralie Fargeat",
    "genre": "Horror"
  },
  {
    "title": "Anora",
    "year": 2024,
    "director": "Sean Baker",
    "genre": "Comedy"
  },
  {
    "title": "Challengers",
    "year": 2024,
    "director": "Luca Guadagnino",
    "genre": "Drama"
  },
  {
    "title": "Civil War",
    "year": 2024,
    "director": "Alex Garland",
    "genre": "Action"
  },
  {
    "title": "Nosferatu",
    "year": 2024,
    "director": "Robert Eggers",
    "genre": "Horror"
  },
  {
    "title": "The Brutalist",
    "year": 2024,
    "director": "Brady Corbet",
    "genre": "Drama"
  },
  {
    "title": "Conclave",
    "year": 2024,
    "director": "Edward Berger",
    "genre": "Thriller"
  },
  {
    "title": "Sing Sing",
    "year": 2024,
    "director": "Greg Kwedar",
    "genre": "Drama"
  },
  {
    "title": "A Real Pain",
    "year": 2024,
    "director": "Jesse Eisenberg",
    "genre": "Comedy"
  },
  {
    "title": "Wicked",
    "year": 2024,
    "director": "Jon M. Chu",
    "genre": "Musical"
  },
  {
    "title": "Alien: Romulus",
    "year": 2024,
    "director": "Fede Álvarez",
    "genre": "Horror"
  },
  {
    "title": "Monkey Man",
    "year": 2024,
    "director": "Dev Patel",
    "genre": "Action"
  },
  {
    "title": "Kingdom of the Planet of the Apes",
    "year": 2024,
    "director": "Wes Ball",
    "genre": "Sci-Fi"
  },
  {
    "title": "Inside Out 2",
    "year": 2024,
    "director": "Kelsey Mann",
    "genre": "Animation"
  },
  {
    "title": "Gladiator II",
    "year": 2024,
    "director": "Ridley Scott",
    "genre": "Action"
  },
  {
    "title": "The Wild Robot",
    "year": 2024,
    "director": "Chris Sanders",
    "genre": "Animation"
  },
  {
    "title": "Nickel Boys",
    "year": 2024,
    "director": "RaMell Ross",
    "genre": "Drama"
  },
  {
    "title": "The Apprentice",
    "year": 2024,
    "director": "Ali Abbasi",
    "genre": "Drama"
  },
  {
    "title": "Love Lies Bleeding",
    "year": 2024,
    "director": "Rose Glass",
    "genre": "Thriller"
  },
  {
    "title": "Kinds of Kindness",
    "year": 2024,
    "director": "Yorgos Lanthimos",
    "genre": "Comedy"
  },
  {
    "title": "Longlegs",
    "year": 2024,
    "director": "Osgood Perkins",
    "genre": "Horror"
  },
  {
    "title": "Heretic",
    "year": 2024,
    "director": "Scott Beck and Bryan Woods",
    "genre": "Horror"
  },
  {
    "title": "The Naked Gun",
    "year": 2025,
    "director": "Akiva Schaffer",
    "genre": "Comedy"
  },
  {
    "title": "Happy Gilmore 2",
    "year": 2025,
    "director": "Kyle Newacheck",
    "genre": "Comedy"
  },
  {
    "title": "Monty Python's Life of Brian",
    "year": 1979,
    "director": "Terry Jones",
    "genre": "Comedy"
  },
  {
    "title": "Monty Python's The Meaning of Life",
    "year": 1983,
    "director": "Terry Jones and Terry Gilliam",
    "genre": "Comedy"
  },
  {
    "title": "Naked Gun 33⅓: The Final Insult",
    "year": 1994,
    "director": "Peter Segal",
    "genre": "Comedy"
  },
  {
    "title": "Train Dreams",
    "year": 2025,
    "director": "Clint Bentley",
    "genre": "Drama",
    "artworkUrl": "/posters/37e98f8dff3a9842.webp"
  }
];

const FILM_ADDITIONS: FilmReference[] = [
  { "title": "I Heart Huckabees", "year": 2004, "director": "David O. Russell", "genre": "Comedy" },
  { "title": "Bottle Rocket", "year": 1996, "director": "Wes Anderson", "genre": "Comedy" },
  { "title": "The Darjeeling Limited", "year": 2007, "director": "Wes Anderson", "genre": "Comedy" },
  { "title": "Asteroid City", "year": 2023, "director": "Wes Anderson", "genre": "Comedy" },
  { "title": "Adaptation.", "year": 2002, "director": "Spike Jonze", "genre": "Comedy" },
  { "title": "Hard Eight", "year": 1996, "director": "Paul Thomas Anderson", "genre": "Crime" },
  { "title": "Inherent Vice", "year": 2014, "director": "Paul Thomas Anderson", "genre": "Mystery" },
  { "title": "The Life Aquatic with Steve Zissou", "year": 2004, "director": "Wes Anderson", "genre": "Comedy" },
  { "title": "Miller's Crossing", "year": 1990, "director": "Joel Coen", "genre": "Crime" },
  { "title": "Barton Fink", "year": 1991, "director": "Joel Coen", "genre": "Drama" },
  { "title": "Raising Arizona", "year": 1987, "director": "Joel Coen", "genre": "Comedy" },
  { "title": "The Ballad of Buster Scruggs", "year": 2018, "director": "Joel and Ethan Coen", "genre": "Western" },
  { "title": "The Man Who Wasn't There", "year": 2001, "director": "Joel Coen", "genre": "Crime" },
  { "title": "Walk Hard: The Dewey Cox Story", "year": 2007, "director": "Jake Kasdan", "genre": "Comedy" },
  { "title": "Popstar: Never Stop Never Stopping", "year": 2016, "director": "Akiva Schaffer and Jorma Taccone", "genre": "Comedy" },
  { "title": "MacGruber", "year": 2010, "director": "Jorma Taccone", "genre": "Comedy" },
  { "title": "Black Dynamite", "year": 2009, "director": "Scott Sanders", "genre": "Comedy" },
  { "title": "Wet Hot American Summer", "year": 2001, "director": "David Wain", "genre": "Comedy" },
  { "title": "Best in Show", "year": 2000, "director": "Christopher Guest", "genre": "Comedy" },
  { "title": "Waiting for Guffman", "year": 1996, "director": "Christopher Guest", "genre": "Comedy" },
  { "title": "A Mighty Wind", "year": 2003, "director": "Christopher Guest", "genre": "Comedy" },
  { "title": "This Is Spinal Tap", "year": 1984, "director": "Rob Reiner", "genre": "Comedy" },
  { "title": "The Death of Stalin", "year": 2017, "director": "Armando Iannucci", "genre": "Comedy" },
  { "title": "The Guard", "year": 2011, "director": "John Michael McDonagh", "genre": "Comedy" },
  { "title": "Four Lions", "year": 2010, "director": "Chris Morris", "genre": "Comedy" },
  { "title": "Kiss Kiss Bang Bang", "year": 2005, "director": "Shane Black", "genre": "Crime" },
  { "title": "Grosse Pointe Blank", "year": 1997, "director": "George Armitage", "genre": "Comedy" },
  { "title": "Election", "year": 1999, "director": "Alexander Payne", "genre": "Comedy" },
  { "title": "Adventureland", "year": 2009, "director": "Greg Mottola", "genre": "Comedy" },
  { "title": "Frances Ha", "year": 2012, "director": "Noah Baumbach", "genre": "Comedy" },
  { "title": "Tenebrae", "year": 1982, "director": "Dario Argento", "genre": "Horror" },
  { "title": "Phenomena", "year": 1985, "director": "Dario Argento", "genre": "Horror" },
  { "title": "Opera", "year": 1987, "director": "Dario Argento", "genre": "Horror" },
  { "title": "The Beyond", "year": 1981, "director": "Lucio Fulci", "genre": "Horror" },
  { "title": "Zombie", "year": 1979, "director": "Lucio Fulci", "genre": "Horror" },
  { "title": "The House by the Cemetery", "year": 1981, "director": "Lucio Fulci", "genre": "Horror" },
  { "title": "Re-Animator", "year": 1985, "director": "Stuart Gordon", "genre": "Horror" },
  { "title": "From Beyond", "year": 1986, "director": "Stuart Gordon", "genre": "Horror" },
  { "title": "Society", "year": 1989, "director": "Brian Yuzna", "genre": "Horror" },
  { "title": "Possession", "year": 1981, "director": "Andrzej Żuławski", "genre": "Horror" },
  { "title": "Near Dark", "year": 1987, "director": "Kathryn Bigelow", "genre": "Horror" },
  { "title": "The Changeling", "year": 1980, "director": "Peter Medak", "genre": "Horror" },
  { "title": "Lake Mungo", "year": 2008, "director": "Joel Anderson", "genre": "Horror" },
  { "title": "Raw", "year": 2016, "director": "Julia Ducournau", "genre": "Horror" },
  { "title": "Saint Maud", "year": 2019, "director": "Rose Glass", "genre": "Horror" },
  { "title": "The Empty Man", "year": 2020, "director": "David Prior", "genre": "Horror" },
  { "title": "Pulse", "year": 2001, "director": "Kiyoshi Kurosawa", "genre": "Horror" },
  { "title": "Audition", "year": 1999, "director": "Takashi Miike", "genre": "Horror" },
  { "title": "Noroi: The Curse", "year": 2005, "director": "Koji Shiraishi", "genre": "Horror" },
  { "title": "Oddity", "year": 2024, "director": "Damian Mc Carthy", "genre": "Horror" },
  { "title": "Police Story 2", "year": 1988, "director": "Jackie Chan", "genre": "Action" },
  { "title": "Project A", "year": 1983, "director": "Jackie Chan", "genre": "Action" },
  { "title": "Project A Part II", "year": 1987, "director": "Jackie Chan", "genre": "Action" },
  { "title": "Wheels on Meals", "year": 1984, "director": "Sammo Hung", "genre": "Action" },
  { "title": "Dragons Forever", "year": 1988, "director": "Sammo Hung", "genre": "Action" },
  { "title": "Hard Boiled", "year": 1992, "director": "John Woo", "genre": "Action" },
  { "title": "A Better Tomorrow", "year": 1986, "director": "John Woo", "genre": "Action" },
  { "title": "Bullet in the Head", "year": 1990, "director": "John Woo", "genre": "Action" },
  { "title": "Once Upon a Time in China", "year": 1991, "director": "Tsui Hark", "genre": "Action" },
  { "title": "The 36th Chamber of Shaolin", "year": 1978, "director": "Lau Kar-leung", "genre": "Action" },
  { "title": "Five Deadly Venoms", "year": 1978, "director": "Chang Cheh", "genre": "Action" },
  { "title": "Lady Snowblood", "year": 1973, "director": "Toshiya Fujita", "genre": "Action" },
  { "title": "Lone Wolf and Cub: Sword of Vengeance", "year": 1972, "director": "Kenji Misumi", "genre": "Action" },
  { "title": "Tokyo Godfathers", "year": 2003, "director": "Satoshi Kon", "genre": "Animation" },
  { "title": "The Girl Who Leapt Through Time", "year": 2006, "director": "Mamoru Hosoda", "genre": "Animation" },
  { "title": "All That Jazz", "year": 1979, "director": "Bob Fosse", "genre": "Musical" },
  { "title": "Network", "year": 1976, "director": "Sidney Lumet", "genre": "Drama" },
  { "title": "The Conversation", "year": 1974, "director": "Francis Ford Coppola", "genre": "Thriller" },
  { "title": "The Parallax View", "year": 1974, "director": "Alan J. Pakula", "genre": "Thriller" },
  { "title": "Three Days of the Condor", "year": 1975, "director": "Sydney Pollack", "genre": "Thriller" },
  { "title": "Klute", "year": 1971, "director": "Alan J. Pakula", "genre": "Thriller" },
  { "title": "Blow Out", "year": 1981, "director": "Brian De Palma", "genre": "Thriller" },
  { "title": "Dressed to Kill", "year": 1980, "director": "Brian De Palma", "genre": "Thriller" },
  { "title": "Body Double", "year": 1984, "director": "Brian De Palma", "genre": "Thriller" },
  { "title": "The Long Goodbye", "year": 1973, "director": "Robert Altman", "genre": "Crime" },
  { "title": "California Split", "year": 1974, "director": "Robert Altman", "genre": "Comedy" },
  { "title": "McCabe & Mrs. Miller", "year": 1971, "director": "Robert Altman", "genre": "Western" },
  { "title": "Thief", "year": 1981, "director": "Michael Mann", "genre": "Crime" },
  { "title": "To Live and Die in L.A.", "year": 1985, "director": "William Friedkin", "genre": "Crime" },
  { "title": "Manhunter", "year": 1986, "director": "Michael Mann", "genre": "Thriller" },
  { "title": "The Taking of Pelham One Two Three", "year": 1974, "director": "Joseph Sargent", "genre": "Crime" },
  { "title": "The Friends of Eddie Coyle", "year": 1973, "director": "Peter Yates", "genre": "Crime" },
  { "title": "The Driver", "year": 1978, "director": "Walter Hill", "genre": "Crime" },
  { "title": "Charley Varrick", "year": 1973, "director": "Don Siegel", "genre": "Crime" },
  { "title": "The Silent Partner", "year": 1978, "director": "Daryl Duke", "genre": "Thriller" },
  { "title": "Wake in Fright", "year": 1971, "director": "Ted Kotcheff", "genre": "Thriller" },
  { "title": "Walkabout", "year": 1971, "director": "Nicolas Roeg", "genre": "Drama" },
  { "title": "The Cars That Ate Paris", "year": 1974, "director": "Peter Weir", "genre": "Horror" },
  { "title": "Picnic at Hanging Rock", "year": 1975, "director": "Peter Weir", "genre": "Mystery" },
  { "title": "The Last Wave", "year": 1977, "director": "Peter Weir", "genre": "Mystery" },
  { "title": "The Castle", "year": 1997, "director": "Rob Sitch", "genre": "Comedy" },
  { "title": "Chopper", "year": 2000, "director": "Andrew Dominik", "genre": "Crime" },
  { "title": "Animal Kingdom", "year": 2010, "director": "David Michôd", "genre": "Crime" },
  { "title": "Nitram", "year": 2021, "director": "Justin Kurzel", "genre": "Drama" },
  { "title": "Two Hands", "year": 1999, "director": "Gregor Jordan", "genre": "Crime" },
  { "title": "Dìdi", "year": 2024, "director": "Sean Wang", "genre": "Drama" },
  { "title": "Memoir of a Snail", "year": 2024, "director": "Adam Elliot", "genre": "Animation" },
  { "title": "Late Night with the Devil", "year": 2023, "director": "Cameron Cairnes and Colin Cairnes", "genre": "Horror" },
  { "title": "Rebel Ridge", "year": 2024, "director": "Jeremy Saulnier", "genre": "Thriller" },
  { "title": "Dinner in America", "year": 2020, "director": "Adam Rehmeier", "genre": "Comedy" }
];

function referenceIdentity(film: FilmReference) {
  const normalise = (value: string) => value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .toLowerCase();
  return `${normalise(film.title)}::${normalise(film.director)}`;
}

const uniqueFilms = new Map<string, FilmReference>();
for (const film of [...ORIGINAL_FILM_LIBRARY, ...FILM_ADDITIONS, ...expansion, ...expansionTwo]) {
  const key = referenceIdentity(film);
  const existing = uniqueFilms.get(key);
  if (!existing || film.year < existing.year) uniqueFilms.set(key, film);
}
// Expansion 3 comes from TMDB and is already free of repeats; a remake by the
// same director (Funny Games 1997 and 2007) is a different film, so only a
// match within a year counts as the same.
for (const film of expansionThree as FilmReference[]) {
  const key = referenceIdentity(film);
  const existing = uniqueFilms.get(key);
  if (existing && Math.abs(existing.year - film.year) <= 1) continue;
  uniqueFilms.set(existing ? `${key}::${film.year}` : key, film);
}

// One name per genre in the filters.
const GENRE_ALIASES: Record<string, string> = { "Science Fiction": "Sci-Fi", Historical: "History", Biography: "History", Sports: "Sport", Suspense: "Thriller" };

// Streaming-only films (no disc release) from the original list. The library
// holds films you can own on disc.
const STREAMING_ONLY = new Set([
  "train dreams::2025",
  "glass onion a knives out mystery::2022",
  "dont look up::2021",
  "im thinking of ending things::2020",
  "happy gilmore 2::2025",
  "rebel ridge::2024",
  "mowgli legend of the jungle::2018",
  "hubie halloween::2020",
  "the pale blue eye::2022",
  "war machine::2017",
]);

// Second names of films listed twice are dropped (see FILM_KEY_ALIASES).
export const FILM_LIBRARY = Array.from(uniqueFilms.values()).filter((film) => {
  const key = rawFilmKey(film.title, film.year);
  return !(key in FILM_KEY_ALIASES) && !STREAMING_ONLY.has(key);
}).map((film) => ({
  ...film,
  genre: GENRE_ALIASES[film.genre] ?? film.genre,
  artworkUrl: film.artworkUrl || (additionalCovers as Record<string, string>)[`${film.title}::${film.year}`],
}));

// The hand-picked core of the library (the original list), used for Home's
// daily picks so they lean to well-known films rather than the long tail.
const ORIGINAL_KEYS = new Set(ORIGINAL_FILM_LIBRARY.map((film) => rawFilmKey(film.title, film.year)));
export const FEATURED_FILMS = FILM_LIBRARY.filter((film) => film.artworkUrl && ORIGINAL_KEYS.has(rawFilmKey(film.title, film.year)));
