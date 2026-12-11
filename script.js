
// ToDoの追加・完了・削除、ジャンル分け、日付とカレンダーの連動
// 保存先は、このブラウザ内のlocalStorageです。
const STORAGE_KEY = 'class-todo-items-v1';
const CATEGORIES = {
  school: '学校',
  club: '部活',
  other: 'その他'
};
const GENRES = {
  school: ['国語', '数学', '英語', '理科', '社会', 'その他'],
  club: ['練習', '試合・大会', '連絡', '準備・持ち物', 'その他'],
  other: ['家庭', '買い物', '予定', 'その他']
};

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const dateInput = document.getElementById('todo-date');
const genreSelect = document.getElementById('genre-select');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const heading = document.getElementById('todo-heading');
const taskCount = document.getElementById('task-count');
const listCaption = document.getElementById('list-caption');
const showAllButton = document.getElementById('show-all-button');
const categoryTabs = document.querySelectorAll('.category-tab');
const todayLabel = document.getElementById('today-label');
const monthLabel = document.getElementById('month-label');
const calendarGrid = document.getElementById('calendar-grid');
const selectedDateLabel = document.getElementById('selected-date-label');
const previousMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

const today = new Date();
const todayString = toDateString(today);
let selectedCategory = 'school';
let selectedDate = null;
let todos = loadTodos();
let calendarYear = today.getFullYear();
let calendarMonth = today.getMonth();

// 以前のToDoデータも表示できるように、未設定項目に初期値を補います。
todos = todos.map(todo => ({
  ...todo,
  category: CATEGORIES[todo.category] ? todo.category : 'school',
  genre: GENRES[CATEGORIES[todo.category] ? todo.category : 'school'].includes(todo.genre)
    ? todo.genre
    : 'その他',
  dueDate: typeof todo.dueDate === 'string' ? todo.dueDate : ''
}));

dateInput.value = todayString;
updateGenreOptions();
updateCategoryTabs();
renderTodayLabel();
render();
renderCalendar();

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  const dueDate = dateInput.value;
  if (!text || !dueDate) return;

  todos.push({
    id: createId(),
    text,
    completed: false,
    category: selectedCategory,
    genre: genreSelect.value,
    dueDate
  });

  selectedDate = dueDate;
  const [year, month] = dueDate.split('-').map(Number);
  calendarYear = year;
  calendarMonth = month - 1;

  input.value = '';
  saveAndRender();
  renderCalendar();
  input.focus();
});

categoryTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    selectedCategory = tab.dataset.category;
    updateCategoryTabs();
    updateGenreOptions();
    render();
    renderCalendar();
  });
});

showAllButton.addEventListener('click', () => {
  selectedDate = null;
  render();
  renderCalendar();
});

previousMonthButton.addEventListener('click', () => {
  calendarMonth--;
  if (calendarMonth < 0) {
    calendarMonth = 11;
    calendarYear--;
  }
  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  calendarMonth++;
  if (calendarMonth > 11) {
    calendarMonth = 0;
    calendarYear++;
  }
  renderCalendar();
});

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return '日付未設定';
  const [year, month, day] = dateString.split('-').map(Number);
  return `${year}年${month}月${day}日`;
}

function loadTodos() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  render();
  renderCalendar();
}

function updateCategoryTabs() {
  categoryTabs.forEach(tab => {
    const isActive = tab.dataset.category === selectedCategory;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-pressed', String(isActive));
  });
}

function updateGenreOptions() {
  const previousValue = genreSelect.value;
  genreSelect.replaceChildren();

  GENRES[selectedCategory].forEach(genre => {
    const option = document.createElement('option');
    option.value = genre;
    option.textContent = genre;
    genreSelect.append(option);
  });

  if (GENRES[selectedCategory].includes(previousValue)) {
    genreSelect.value = previousValue;
  }
}

function render() {
  list.replaceChildren();
  heading.textContent = `${CATEGORIES[selectedCategory]} ToDoリスト`;

  const categoryTodos = todos.filter(todo => todo.category === selectedCategory);
  const visibleTodos = selectedDate
    ? categoryTodos.filter(todo => todo.dueDate === selectedDate)
    : categoryTodos;

  const incompleteCount = visibleTodos.filter(todo => !todo.completed).length;
  taskCount.textContent = `${incompleteCount}件`;

  listCaption.textContent = selectedDate
    ? `${formatDate(selectedDate)}のToDo`
    : 'すべてのToDo';

  selectedDateLabel.textContent = selectedDate
    ? `現在：${formatDate(selectedDate)}のToDoを表示中`
    : '現在：すべてのToDoを表示中';

  visibleTodos.forEach(todo => {
    const item = document.createElement('li');
    item.className = 'todo-item' + (todo.completed ? ' completed' : '');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);
    check.setAttribute('aria-label', todo.text + 'を完了にする');
    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    const content = document.createElement('div');
    content.className = 'todo-content';

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const details = document.createElement('div');
    details.className = 'todo-details';

    const genre = document.createElement('span');
    genre.className = 'genre-tag';
    genre.textContent = todo.genre || 'その他';

    const dueDate = document.createElement('span');
    dueDate.className = 'due-date';
    dueDate.textContent = formatDate(todo.dueDate);

    details.append(genre, dueDate);
    content.append(text, details);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';
    deleteButton.setAttribute('aria-label', todo.text + 'を削除');
    deleteButton.addEventListener('click', () => {
      todos = todos.filter(item => item.id !== todo.id);
      saveAndRender();
    });

    item.append(check, content, deleteButton);
    list.append(item);
  });

  emptyMessage.hidden = visibleTodos.length > 0;
}

function renderTodayLabel() {
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  };
  todayLabel.textContent = today.toLocaleDateString('ja-JP', options);
}

function renderCalendar() {
  calendarGrid.replaceChildren();
  monthLabel.textContent = `${calendarYear}年 ${calendarMonth + 1}月`;

  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];

  weekdays.forEach((weekday, index) => {
    const cell = document.createElement('div');
    cell.className = 'calendar-cell calendar-weekday';

    if (index === 0) cell.classList.add('sunday');
    if (index === 6) cell.classList.add('saturday');

    cell.textContent = weekday;
    calendarGrid.append(cell);
  });

  const firstWeekday = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  for (let i = 0; i < firstWeekday; i++) {
    const blank = document.createElement('div');
    blank.className = 'calendar-cell';
    blank.setAttribute('aria-hidden', 'true');
    calendarGrid.append(blank);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const weekday = new Date(calendarYear, calendarMonth, day).getDay();

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'calendar-cell calendar-day';
    cell.setAttribute('aria-label', formatDate(cellDate));

    if (weekday === 0) cell.classList.add('sunday');
    if (weekday === 6) cell.classList.add('saturday');
    if (cellDate === todayString) cell.classList.add('today');

    if (cellDate === selectedDate) {
      cell.classList.add('selected');
      cell.setAttribute('aria-pressed', 'true');
    } else {
      cell.setAttribute('aria-pressed', 'false');
    }

    const dayNumber = document.createElement('span');
    dayNumber.className = 'day-number';
    dayNumber.textContent = day;
    cell.append(dayNumber);

    const dayTodos = todos.filter(todo =>
      todo.category === selectedCategory && todo.dueDate === cellDate
    );

    if (dayTodos.length > 0) {
      const marker = document.createElement('span');
      marker.className = 'task-marker';
      marker.setAttribute('aria-hidden', 'true');
      cell.append(marker);
      cell.title = `ToDo ${dayTodos.length}件`;
    }

    cell.addEventListener('click', () => {
      selectedDate = selectedDate === cellDate ? null : cellDate;
      dateInput.value = selectedDate || todayString;
      render();
      renderCalendar();
    });

    calendarGrid.append(cell);
  }
}
