// ============ INTEGRACIÓN COMPLETA PARA ÉCRAN INFINI ============

// Instancia global de la API
const movieAPI = new MovieAPI();

// Variables globales
let allMovies = [];
let currentUser = null;

// ============ INICIALIZACIÓN ============

// Función principal de inicialización
async function initializeApp() {
  console.log('🚀 Inicializando Écran Infini...');

  try {
    // Cargar películas desde el backend
    await loadMovies();

    // Verificar autenticación
    checkAuthentication();

    // Configurar event listeners
    setupEventListeners();

    console.log('✅ Aplicación inicializada correctamente');
  } catch (error) {
    console.error('❌ Error inicializando aplicación:', error);
    // Mostrar mensaje de error al usuario
    showError('Error al cargar la aplicación. Revisa la consola para más detalles.');
  }
}

// Cargar películas desde el backend
async function loadMovies() {
  try {
    console.log('📥 Cargando películas desde el backend...');
    const movies = await movieAPI.getAllMovies();
    allMovies = movies;
    displayMovies(movies);
    console.log(`✅ ${movies.length} películas cargadas`);
  } catch (error) {
    console.error('❌ Error cargando películas:', error);
    showError('No se pudieron cargar las películas. Verifica que el backend esté funcionando.');
  }
}

// Verificar si hay usuario autenticado
function checkAuthentication() {
  const token = localStorage.getItem('authToken');
  if (token) {
    movieAPI.token = token;
    currentUser = { authenticated: true };
    showAuthenticatedUI();
    console.log('👤 Usuario autenticado encontrado');
  } else {
    showGuestUI();
    console.log('👤 Usuario no autenticado');
  }
}

// Configurar event listeners
function setupEventListeners() {
  // Formularios de autenticación
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('registerForm').addEventListener('submit', handleRegister);
  document.getElementById('reviewForm').addEventListener('submit', handleReviewSubmit);
}

// ============ AUTENTICACIÓN ============

// Mostrar modal de login
function showLoginModal() {
  const modal = new bootstrap.Modal(document.getElementById('loginModal'));
  modal.show();
}

// Mostrar modal de registro
function showRegisterModal() {
  const modal = new bootstrap.Modal(document.getElementById('registerModal'));
  modal.show();
}

// Manejar login
async function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    console.log('🔐 Intentando login...');
    const result = await movieAPI.login(email, password);

    if (result.token) {
      console.log('✅ Login exitoso');
      showSuccess('¡Bienvenido de vuelta!');

      // Cerrar modal y recargar
      bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
      setTimeout(() => location.reload(), 1000);
    } else {
      showError('Credenciales incorrectas');
    }
  } catch (error) {
    console.error('❌ Error en login:', error);
    showError('Error al iniciar sesión. Inténtalo de nuevo.');
  }
}

// Manejar registro
async function handleRegister(event) {
  event.preventDefault();

  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;

  try {
    console.log('📝 Intentando registro...');
    const result = await movieAPI.register(email, password, name);

    if (result.user) {
      console.log('✅ Registro exitoso');
      showSuccess('¡Cuenta creada exitosamente! Ahora puedes iniciar sesión.');

      // Cerrar modal de registro y abrir login
      bootstrap.Modal.getInstance(document.getElementById('registerModal')).hide();
      setTimeout(() => showLoginModal(), 500);
    } else {
      showError(result.message || 'Error al crear la cuenta');
    }
  } catch (error) {
    console.error('❌ Error en registro:', error);
    showError('Error al crear la cuenta. Inténtalo de nuevo.');
  }
}

// Cerrar sesión
function logout() {
  localStorage.removeItem('authToken');
  movieAPI.token = null;
  currentUser = null;
  location.reload();
}

// ============ PELÍCULAS ============

// Buscar películas
async function searchMovies(query) {
  if (!query || query.trim() === '') {
    displayMovies(allMovies);
    return;
  }

  try {
    console.log(`🔍 Buscando: "${query}"`);
    const results = await movieAPI.searchMovies(query);

    // Registrar búsqueda si está autenticado
    if (movieAPI.token) {
      await movieAPI.recordSearch(query, results.length);
    }

    displayMovies(results);
    console.log(`✅ ${results.length} resultados encontrados`);
  } catch (error) {
    console.error('❌ Error en búsqueda:', error);
    // Fallback a búsqueda local
    const filtered = allMovies.filter(movie =>
      movie.title.toLowerCase().includes(query.toLowerCase()) ||
      movie.review.toLowerCase().includes(query.toLowerCase())
    );
    displayMovies(filtered);
    console.log('Usando búsqueda local como respaldo');
  }
}

// Mostrar películas en el DOM
function displayMovies(movies) {
  const container = document.getElementById('movies-container');

  if (!container) {
    console.error('❌ No se encontró el contenedor de películas');
    return;
  }

  if (!movies || movies.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center">
        <p class="text-warning">No se encontraron películas</p>
      </div>
    `;
    return;
  }

  container.innerHTML = movies.map(movie => `
    <div class="col-md-3 mb-4">
      <div class="card h-100 bg-dark text-white border-warning">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title titulo-carousel text-warning">${movie.title}</h5>
          <p class="card-text texto-cuerpo small flex-grow-1">${movie.review}</p>
          <div class="mt-auto">
            ${movieAPI.token ? `
              <button class="btn btn-outline-warning btn-sm me-2" onclick="addToFavorites('${movie._id}')">
                <i class="fas fa-heart"></i> Favorito
              </button>
              <button class="btn btn-outline-warning btn-sm me-2" onclick="addReview('${movie._id}', '${movie.title}')">
                <i class="fas fa-star"></i> Reseñar
              </button>
              <button class="btn btn-outline-warning btn-sm" onclick="showReviews('${movie._id}', '${movie.title}')">
                <i class="fas fa-comments"></i> Ver Reseñas
              </button>
            ` : `
              <p class="text-muted small"><em>Inicia sesión para reseñar y guardar favoritos</em></p>
            `}
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

// ============ FAVORITOS ============

async function addToFavorites(movieId) {
  try {
    console.log(`❤️ Agregando a favoritos: ${movieId}`);
    const result = await movieAPI.addToFavorites(movieId);

    if (result.message) {
      showSuccess('¡Agregado a favoritos!');
    } else {
      showError('Error al agregar a favoritos');
    }
  } catch (error) {
    console.error('❌ Error agregando favorito:', error);
    showError('Error al agregar a favoritos');
  }
}

// ============ RESEÑAS ============

async function addReview(movieId, movieTitle) {
  // Limpiar formulario
  document.getElementById('reviewForm').reset();
  document.getElementById('reviewModalTitle').textContent = `Reseñar: ${movieTitle}`;

  // Guardar movieId en el formulario
  document.getElementById('reviewForm').dataset.movieId = movieId;

  // Mostrar modal
  const modal = new bootstrap.Modal(document.getElementById('reviewModal'));
  modal.show();
}

async function handleReviewSubmit(event) {
  event.preventDefault();

  const movieId = event.target.dataset.movieId;
  const rating = document.getElementById('reviewRating').value;
  const comment = document.getElementById('reviewComment').value;

  try {
    console.log(`⭐ Enviando reseña para película: ${movieId}`);
    const result = await movieAPI.addReview(movieId, rating, comment);

    if (result.review) {
      showSuccess('¡Reseña enviada exitosamente!');
      bootstrap.Modal.getInstance(document.getElementById('reviewModal')).hide();
    } else {
      showError('Error al enviar la reseña');
    }
  } catch (error) {
    console.error('❌ Error enviando reseña:', error);
    showError('Error al enviar la reseña');
  }
}

async function showReviews(movieId, movieTitle) {
  try {
    console.log(`📖 Cargando reseñas para: ${movieTitle}`);
    const reviews = await movieAPI.getMovieReviews(movieId);

    if (reviews && reviews.length > 0) {
      const reviewsHtml = reviews.map(review => `
        <div class="review-item mb-3 p-3 bg-secondary rounded">
          <div class="d-flex justify-content-between">
            <strong>${review.user?.name || 'Usuario'}</strong>
            <span>${'⭐'.repeat(review.rating)}</span>
          </div>
          <p class="mt-2">${review.comment}</p>
          <small class="text-muted">${new Date(review.createdAt).toLocaleDateString()}</small>
        </div>
      `).join('');

      // Crear modal dinámico para mostrar reseñas
      const reviewsModal = document.createElement('div');
      reviewsModal.className = 'modal fade';
      reviewsModal.innerHTML = `
        <div class="modal-dialog modal-lg">
          <div class="modal-content bg-dark text-white">
            <div class="modal-header border-warning">
              <h5 class="modal-title text-warning">Reseñas: ${movieTitle}</h5>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
              ${reviewsHtml}
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(reviewsModal);
      const modal = new bootstrap.Modal(reviewsModal);
      modal.show();

      // Limpiar modal después de cerrarlo
      reviewsModal.addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(reviewsModal);
      });
    } else {
      showSuccess('Esta película aún no tiene reseñas. ¡Sé el primero en reseñarla!');
    }
  } catch (error) {
    console.error('❌ Error cargando reseñas:', error);
    showError('Error al cargar las reseñas');
  }
}

// ============ UI HELPERS ============

function showAuthenticatedUI() {
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('user-section').style.display = 'block';
  // Aquí podrías mostrar el nombre del usuario si lo tienes
}

function showGuestUI() {
  document.getElementById('auth-section').style.display = 'block';
  document.getElementById('user-section').style.display = 'none';
}

function showSuccess(message) {
  // Crear toast de éxito
  const toast = document.createElement('div');
  toast.className = 'alert alert-success alert-dismissible fade show position-fixed';
  toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
  toast.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  document.body.appendChild(toast);

  // Auto-remover después de 3 segundos
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 3000);
}

function showError(message) {
  // Crear toast de error
  const toast = document.createElement('div');
  toast.className = 'alert alert-danger alert-dismissible fade show position-fixed';
  toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
  toast.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  document.body.appendChild(toast);

  // Auto-remover después de 5 segundos
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 5000);
}

function logoutUser() {
  movieAPI.logout();
  location.reload();
}

// Funciones de usuario
async function addToFavorites(movieId) {
  try {
    await movieAPI.addToFavorites(movieId);
    alert('✅ Agregado a favoritos');
  } catch (error) {
    alert('❌ Error: ' + error.message);
  }
}

async function addReview(movieId) {
  const rating = prompt('Puntuación (1-5):');
  const comment = prompt('Tu reseña:');

  if (!rating || !comment) return;

  try {
    await movieAPI.addReview(movieId, parseInt(rating), comment);
    alert('✅ Reseña agregada');
  } catch (error) {
    alert('❌ Error: ' + error.message);
  }
}

async function showReviews(movieId) {
  try {
    const reviews = await movieAPI.getMovieReviews(movieId);
    const reviewsText = reviews.length > 0
      ? reviews.map(r => `${r.user.name} (${r.rating}⭐): ${r.comment}`).join('\n\n')
      : 'No hay reseñas aún';

    alert(`Reseñas de la película:\n\n${reviewsText}`);
  } catch (error) {
    alert('❌ Error cargando reseñas: ' + error.message);
  }
}

// UI Functions
function showAuthenticatedUI() {
  // Agrega botones de login/logout según tu diseño
  const authDiv = document.getElementById('authSection');
  if (authDiv) {
    authDiv.innerHTML = `
      <button onclick="logoutUser()">Cerrar Sesión</button>
      <button onclick="showUserFavorites()">Mis Favoritos</button>
    `;
  }
}

function showGuestUI() {
  const authDiv = document.getElementById('authSection');
  if (authDiv) {
    authDiv.innerHTML = `
      <button onclick="loginUser()">Iniciar Sesión</button>
      <button onclick="registerUser()">Registrarse</button>
    `;
  }
}

async function showUserFavorites() {
  try {
    const favorites = await movieAPI.getUserFavorites();
    const favoritesText = favorites.length > 0
      ? favorites.map(f => f.movie.title).join('\n')
      : 'No tienes películas favoritas aún';

    alert(`Tus películas favoritas:\n\n${favoritesText}`);
  } catch (error) {
    alert('❌ Error: ' + error.message);
  }
}

// ============ BACKUP: Tus películas originales ============
// Si el backend falla, usa estas como respaldo
const localMovies = [
  { title: "PERFECT BLUE", review: "Un thriller psicológico animado que difumina la línea entre la realidad y la fantasía." },
  { title: "KILL BILL", review: "Una épica historia de venganza llena de acción, sangre y referencias al cine de artes marciales." },
  { title: "PORTRAIT OF A LADY ON FIRE", review: "Un romance de época visualmente deslumbrante que explora la mirada y el deseo." },
  { title: "BLUE JASMINE", review: "El retrato tragicómico de una mujer de la alta sociedad lidiando con su caída en desgracia." },
  { title: "EYES WIDE SHUT", review: "Una odisea onírica y perturbadora sobre el matrimonio, los celos y el deseo oculto." },
  { title: "BLACK SWAN", review: "El descenso a la locura de una bailarina consumida por la búsqueda de la perfección." },
  { title: "MARIA", review: "Un intenso drama biográfico que explora la vida y el legado de una figura icónica." },
  { title: "AMERICAN PSYCHO", review: "Una sátira oscura y sangrienta sobre la superficialidad y el vacío del yuppie neoyorquino." },
  { title: "MARIE ANTOINETTE", review: "Una visión pop e incomprendida de la icónica reina de Francia, atrapada en el lujo." },
  { title: "LOST IN TRANSLATION", review: "Dos almas solitarias encuentran una conexión fugaz en medio del neón de Tokio." },
  { title: "CRUEL INTENTIONS", review: "Juegos de poder, seducción y manipulación entre los adolescentes de la élite de Manhattan." },
  { title: "POOR THINGS", review: "Un cuento de hadas surrealista y feminista sobre el despertar y la evolución de Bella Baxter." }
];