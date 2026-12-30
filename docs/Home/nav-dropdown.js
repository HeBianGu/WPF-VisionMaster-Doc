/* 主导航下拉子菜单交互 */
var navItems = document.querySelectorAll('.nav-item');
function closeMenus() {
    navItems.forEach(function (item) {
        item.classList.remove('is-open');
        var toggle = item.querySelector('.nav-dropdown-toggle');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
}
navItems.forEach(function (item) {
    var toggle = item.querySelector('.nav-dropdown-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', function (event) {
        event.preventDefault();
        var wasOpen = item.classList.contains('is-open');
        closeMenus();
        if (!wasOpen) {
            item.classList.add('is-open');
            toggle.setAttribute('aria-expanded', 'true');
        }
    });
});
document.addEventListener('click', function (event) {
    if (!event.target.closest('.nav-item')) closeMenus();
});
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenus();
});
