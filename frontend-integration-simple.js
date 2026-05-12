// ============ INTEGRACIÓN SIMPLIFICADA PARA ÉCRAN INFINI ============

// Variables globales
let allMovies = [];
let userFavorites = [];
let currentUser = null;
// ============ INICIALIZACIÓN ============

// Función principal de inicialización
async function initializeApp() {
  console.log('🚀 Inicializando Écran Infini...');

  try {
    updateAuthUI();
    await loadMovies();

    const token = localStorage.getItem('authToken');
    if (token) {
      await loadUserFavorites();
    }

    setupEventListeners();
    console.log('✅ Aplicación inicializada');
  } catch (error) {
    console.error('❌ Error:', error);
    alert('Error al cargar la aplicación: ' + error.message);
  }
}

function updateAuthUI() {
  const authSection = document.getElementById('auth-section');
  const userSection = document.getElementById('user-section');
  const userNameEl = document.getElementById('user-name');
  const token = localStorage.getItem('authToken');
  const name = localStorage.getItem('userName');

  if (token) {
    if (authSection) authSection.style.display = 'none';
    if (userSection) userSection.style.display = 'block';
    if (userNameEl && name) userNameEl.textContent = name;
  } else {
    if (authSection) authSection.style.display = 'block';
    if (userSection) userSection.style.display = 'none';
  }
}

// Cargar películas
async function loadMovies() {
  try {
    console.log('📥 Cargando películas...');
    const movies = await movieAPI.getAllMovies();
    allMovies = movies;
    displayMovies(movies);
    console.log(`✅ ${movies.length} películas cargadas`);
  } catch (error) {
    console.error('❌ Error cargando películas:', error);
    alert('Error al cargar películas: ' + error.message);
  }
}

// ============ AUTENTICACIÓN ============

function showLoginModal() {
  const modalElement = document.getElementById('loginModal');
  if (modalElement) {
    const bsModal = bootstrap.Modal.getOrCreateInstance(modalElement);
    bsModal.show();
  }
}

function showRegisterModal() {
  const modalElement = document.getElementById('registerModal');
  if (modalElement) {
    const bsModal = bootstrap.Modal.getOrCreateInstance(modalElement);
    bsModal.show();
  }
}

function hideModal(modalId) {
  const modalElement = document.getElementById(modalId);
  if (modalElement) {
    const bsModal = bootstrap.Modal.getOrCreateInstance(modalElement);
    bsModal.hide();
  }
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
      if (result.name) localStorage.setItem('userName', result.name);
      await loadUserFavorites();
      alert('¡Bienvenido!');
      hideModal('loginModal');
      location.reload();
    } else {
      alert('Credenciales incorrectas');
    }
  } catch (error) {
    console.error('❌ Error en login:', error);
    alert('Error al iniciar sesión: ' + error.message);
  }
}

function logout() {
  movieAPI.logout();
  localStorage.removeItem('userName');
  alert('Sesión cerrada');
  location.reload();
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

    if (result.message === 'Usuario registrado' || result._id) {
      console.log('✅ Registro exitoso');
      alert('¡Cuenta creada! Ahora puedes iniciar sesión.');
      hideModal('registerModal');
      setTimeout(() => showLoginModal(), 300);
    } else {
      alert('Error: ' + JSON.stringify(result));
    }
  } catch (error) {
    console.error('❌ Error en registro:', error);
    alert('Error al crear cuenta: ' + error.message);
  }
}

// ============ PELÍCULAS ============

function searchMovies(query) {
  if (!query || query.trim() === '') {
    displayMovies(allMovies);
    return;
  }

  // Búsqueda local como respaldo
  const filtered = allMovies.filter(movie => {
    const title = movie.title ? movie.title.toLowerCase() : '';
    const reviewText = movie.review ? movie.review.toLowerCase() : '';
    return title.includes(query.toLowerCase()) || reviewText.includes(query.toLowerCase());
  });
  displayMovies(filtered);
  console.log(`🔍 ${filtered.length} resultados para "${query}"`);
}

function displayMovies(movies) {
  const container = document.getElementById('movies-container');

  if (!container) {
    console.error('❌ No se encontró el contenedor de películas');
    return;
  }

  if (!movies || movies.length === 0) {
    container.innerHTML = '<div class="col-12 text-center"><p class="text-warning">No se encontraron películas</p></div>';
    return;
  }

  container.innerHTML = movies.map(movie => {
    const isFavorite = userFavorites.some(fav => fav === movie._id);
    const favoriteClass = isFavorite ? 'text-warning' : 'text-light';
    return `
      <div class="col-md-3 mb-4">
        <div class="card h-100 bg-dark text-white border-warning">
          <div style="height: 300px; overflow: hidden; background: #333;">
            ${movie.imageUrl ? `<img src="${movie.imageUrl}" alt="${movie.title}" style="width: 100%; height: 100%; object-fit: cover;">` : '<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #999;">Sin imagen</div>'}
          </div>
          <div class="card-body d-flex flex-column">
            <h5 class="card-title titulo-carousel text-warning">${movie.title}</h5>
            ${movie.year ? `<p class="card-text texto-cuerpo small text-muted">${movie.year} ${movie.director ? '• ' + movie.director : ''}</p>` : ''}
            <p class="card-text texto-cuerpo small flex-grow-1">${movie.review}</p>
            <div class="mt-auto">
              <div class="btn-group w-100" role="group">
                <button class="btn btn-outline-warning btn-sm btn-show-details" data-movie-id="${movie._id}">
                  <i class="fas fa-info-circle"></i> Detalles
                </button>
                <button class="btn btn-outline-warning btn-sm btn-favorite" data-movie-id="${movie._id}">
                  <i class="fas fa-heart ${favoriteClass}"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ============ EVENT LISTENERS ============

function setupEventListeners() {
  // Formularios
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const reviewForm = document.getElementById('reviewForm');

  const contactForm = document.getElementById('contactForm');

  if (loginForm) loginForm.addEventListener('submit', handleLogin);
  if (registerForm) registerForm.addEventListener('submit', handleRegister);
  if (reviewForm) reviewForm.addEventListener('submit', handleReview);
  if (contactForm) contactForm.addEventListener('submit', handleContact);

  const loginButton = document.getElementById('loginButton');
  const registerButton = document.getElementById('registerButton');
  const logoutButton = document.getElementById('logoutButton');
  const movieContainer = document.getElementById('movies-container');

  if (loginButton) loginButton.addEventListener('click', showLoginModal);
  if (registerButton) registerButton.addEventListener('click', showRegisterModal);
  if (logoutButton) logoutButton.addEventListener('click', logout);

  if (movieContainer) {
    movieContainer.addEventListener('click', function(event) {
      const detailsButton = event.target.closest('.btn-show-details');
      const favoriteButton = event.target.closest('.btn-favorite');
      
      if (detailsButton) {
        const movieId = detailsButton.dataset.movieId;
        showMovieDetails(movieId);
      }
      
      if (favoriteButton) {
        const movieId = favoriteButton.dataset.movieId;
        toggleFavorite(movieId);
      }
    });
  }

  // Cerrar modales con botones de cerrar
  document.querySelectorAll('.btn-close').forEach(btn => {
    btn.addEventListener('click', function() {
      const modal = this.closest('.modal');
      if (modal) {
        const bsModal = bootstrap.Modal.getOrCreateInstance(modal);
        bsModal.hide();
      }
    });
  });
}

async function handleReview(event) {
  event.preventDefault();

  if (!movieAPI.token) {
    alert('Debes iniciar sesión para agregar reseñas');
    return;
  }

  const modal = document.getElementById('reviewModal');
  const movieId = modal.dataset.movieId;
  const rating = document.getElementById('reviewRating').value;
  const comment = document.getElementById('reviewComment').value;

  try {
    console.log('📝 Agregando reseña...');
    await movieAPI.addReview(movieId, rating, comment);
    console.log('✅ Reseña agregada');
    alert('¡Reseña agregada exitosamente!');
    hideModal('reviewModal');
    
    // Limpiar formulario
    document.getElementById('reviewForm').reset();
  } catch (error) {
    console.error('❌ Error:', error);
    alert('Error: ' + error.message);
  }
}

// Función auxiliar para mostrar detalles en un modal mejorado
async function showMovieDetails(movieId) {
  try {
    const movie = allMovies.find(m => m._id === movieId);
    if (!movie) return alert('Película no encontrada');

    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'movieDetailsModal';
    modal.tabIndex = '-1';
    modal.innerHTML = `
      <div class="modal-dialog modal-lg">
        <div class="modal-content bg-dark text-white">
          <div class="modal-header border-warning">
            <h5 class="modal-title text-warning">${movie.title}</h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div class="row">
              <div class="col-md-4">
                ${movie.imageUrl ? `<img src="${movie.imageUrl}" alt="${movie.title}" class="img-fluid rounded border border-warning">` : '<div class="bg-secondary p-5 text-center">Sin imagen</div>'}
              </div>
              <div class="col-md-8">
                <p class="mb-2"><strong>Director:</strong> ${movie.director || 'No disponible'}</p>
                <p class="mb-2"><strong>Año:</strong> ${movie.year || 'No disponible'}</p>
                <p class="mb-2"><strong>Géneros:</strong> ${movie.genre ? movie.genre.join(', ') : 'No disponibles'}</p>
                ${movie.rating ? `<p class="mb-2"><strong>Calificación:</strong> <span class="text-warning">⭐ ${movie.rating}/10</span></p>` : ''}
                <hr class="border-warning">
                <p><strong>Reseña:</strong></p>
                <p>${movie.review}</p>
              </div>
            </div>
          </div>
          <div class="modal-footer border-warning">
            <button type="button" class="btn btn-outline-warning" data-bs-dismiss="modal">Cerrar</button>
            <button type="button" class="btn btn-warning" id="addReviewBtn">Agregar Reseña</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();
    
    modal.addEventListener('hidden.bs.modal', () => {
      modal.remove();
    });

    document.getElementById('addReviewBtn').addEventListener('click', () => {
      bsModal.hide();
      showReviewModal(movieId);
    });
  } catch (error) {
    console.error('Error mostrando detalles:', error);
  }
}

// Funciones de favoritos
async function toggleFavorite(movieId) {
  if (!movieAPI.token) {
    alert('Debes iniciar sesión para agregar favoritos');
    return;
  }

  try {
    const isFavorite = userFavorites.some(fav => fav === movieId);
    
    if (isFavorite) {
      await movieAPI.removeFromFavorites(movieId);
      userFavorites = userFavorites.filter(fav => fav !== movieId);
      console.log('❌ Removido de favoritos');
    } else {
      await movieAPI.addToFavorites(movieId);
      userFavorites.push(movieId);
      console.log('✅ Agregado a favoritos');
    }
    
    displayMovies(allMovies);
  } catch (error) {
    console.error('Error con favoritos:', error);
    alert('Error: ' + error.message);
  }
}

async function loadUserFavorites() {
  if (!movieAPI.token) return;
  
  try {
    const favs = await movieAPI.getUserFavorites();
    userFavorites = Array.isArray(favs) ? favs.map(fav => fav.movie._id) : [];
    console.log(`💕 ${userFavorites.length} favoritos cargados`);
  } catch (error) {
    console.error('Error cargando favoritos:', error);
  }
}

async function showReviewModal(movieId) {
  const movie = allMovies.find(m => m._id === movieId);
  if (!movie) return;

  // Usar el modal de reseñas existente
  const modal = document.getElementById('reviewModal');
  if (modal) {
    document.getElementById('reviewModalTitle').textContent = `Reseña de ${movie.title}`;
    modal.dataset.movieId = movieId;
    const bsModal = bootstrap.Modal.getOrCreateInstance(modal);
    bsModal.show();
  }
}

// ============ FORMULARIO DE CONTACTO ============

async function handleContact(event) {
  event.preventDefault();

  const name    = document.getElementById('contactName').value.trim();
  const email   = document.getElementById('contactEmail').value.trim();
  const message = document.getElementById('contactMessage').value.trim();
  const btn      = document.getElementById('contactSubmitBtn');
  const feedback = document.getElementById('contactFeedback');

  btn.disabled = true;
  btn.textContent = 'Enviando...';

  try {
    const response = await fetch('http://localhost:3000/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, message })
    });

    const data = await response.json();

    if (response.ok) {
      feedback.className = 'mt-3 text-center text-success texto-cuerpo';
      feedback.textContent = '¡Mensaje enviado correctamente!';
      document.getElementById('contactForm').reset();
    } else {
      feedback.className = 'mt-3 text-center text-danger texto-cuerpo';
      feedback.textContent = data.error || 'Error al enviar el mensaje.';
    }
  } catch (error) {
    feedback.className = 'mt-3 text-center text-danger texto-cuerpo';
    feedback.textContent = 'No se pudo conectar con el servidor.';
  } finally {
    feedback.style.display = 'block';
    btn.disabled = false;
    btn.textContent = 'Enviar mensaje';
  }
}

// Inicializar cuando se carga la página
// La inicialización se realiza desde index.html con $(document).ready().