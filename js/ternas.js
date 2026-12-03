/* =========================================================
   MILITARY AWARDS — ternas de cada edición
   - Calcula porcentajes y ganadores
   - Panel para que el admin edite ternas, candidatos y votos

   Uso en cada página de edición:
     Ternas.iniciar({ datos: { totalVotes, categories }, render: (datos, ayudantes) => { ... } });
   ========================================================= */
(function () {
    'use strict';

    const ESTADOS = [
        ['auto', 'Automático'],
        ['ganador', 'Ganador'],
        ['empate', 'Empate'],
        ['oficial', 'Ganador oficial'],
    ];

    /* ---------- utilidades ---------- */

    function escapeHTML(valor) {
        return String(valor == null ? '' : valor).replace(/[&<>"']/g, (caracter) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;',
        })[caracter]);
    }

    const clonar = (objeto) => JSON.parse(JSON.stringify(objeto));

    function entero(valor) {
        const numero = Math.floor(Number(valor));
        return Number.isFinite(numero) && numero > 0 ? numero : 0;
    }

    function normalizarDatos(datos) {
        const categorias = Array.isArray(datos && datos.categories) ? datos.categories : [];
        return {
            totalVotes: entero(datos && datos.totalVotes),
            categories: categorias.map((categoria) => {
                const limpia = { name: String((categoria && categoria.name) || '') };
                if (categoria && categoria.main) limpia.main = true;
                const candidatos = Array.isArray(categoria && categoria.candidates) ? categoria.candidates : [];
                limpia.candidates = candidatos.map((candidato) => {
                    const c = {
                        name: String((candidato && candidato.name) || ''),
                        votes: entero(candidato && candidato.votes),
                    };
                    if (candidato && candidato.official) c.official = true;
                    else if (candidato && candidato.winner) c.winner = true;
                    else if (candidato && candidato.tied) c.tied = true;
                    return c;
                });
                return limpia;
            }),
        };
    }

    // 'oficial' | 'ganador' | 'empate' | null
    function estadoCandidato(candidato, categoria) {
        if (candidato.official) return 'oficial';
        if (candidato.winner) return 'ganador';
        const hayGanadorElegido = categoria.candidates.some((c) => c.official || c.winner);
        const maximo = Math.max(0, ...categoria.candidates.map((c) => c.votes));
        if (!hayGanadorElegido && maximo > 0 && candidato.votes === maximo) return 'ganador';
        if (candidato.tied) return 'empate';
        return null;
    }

    function porcentaje(votos, total) {
        return total > 0 ? (votos / total) * 100 : 0;
    }

    function anchoBarra(votos, total) {
        return Math.min(100, porcentaje(votos, total));
    }

    function formatoPorcentaje(votos, total) {
        return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(porcentaje(votos, total)) + '%';
    }

    const ayudantes = { escapeHTML, estadoCandidato, porcentaje, anchoBarra, formatoPorcentaje };

    function estadoDelSelect(candidato) {
        if (candidato.official) return 'oficial';
        if (candidato.winner) return 'ganador';
        if (candidato.tied) return 'empate';
        return 'auto';
    }

    function ponerEstado(candidato, valor) {
        delete candidato.official;
        delete candidato.winner;
        delete candidato.tied;
        if (valor === 'oficial') candidato.official = true;
        else if (valor === 'ganador') candidato.winner = true;
        else if (valor === 'empate') candidato.tied = true;
    }

    function el(etiqueta, atributos = {}, hijos = []) {
        const nodo = document.createElement(etiqueta);
        for (const [nombre, valor] of Object.entries(atributos)) {
            if (valor === false || valor == null) continue;
            if (nombre === 'class') nodo.className = valor;
            else if (nombre === 'text') nodo.textContent = valor;
            else if (nombre.startsWith('on') && typeof valor === 'function') nodo.addEventListener(nombre.slice(2), valor);
            else nodo.setAttribute(nombre, valor === true ? '' : valor);
        }
        for (const hijo of [].concat(hijos)) {
            if (hijo == null || hijo === false) continue;
            nodo.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
        }
        return nodo;
    }

    /* ---------- panel de edición ---------- */

    function abrirEditor({ datos, originales, alAplicar }) {
        let borrador = clonar(datos);
        const inicial = JSON.stringify(borrador);
        const focoPrevio = document.activeElement;

        const lista = el('div', { class: 'ma-ternas-lista' });
        const errorGeneral = el('p', { class: 'ma-panel-error', role: 'alert', hidden: true });

        const total = el('input', {
            class: 'ma-input',
            id: 'maTotalVotos',
            type: 'number',
            min: '0',
            step: '1',
            inputmode: 'numeric',
        });
        total.value = borrador.totalVotes;
        total.addEventListener('input', () => {
            borrador.totalVotes = entero(total.value);
            revisarAvisos();
        });

        const overlay = el('div', {
            class: 'ma-modal ma-activo',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': 'maTernasTitulo',
        }, [
            el('div', { class: 'ma-panel' }, [
                el('div', { class: 'ma-panel-head' }, [
                    el('h2', { id: 'maTernasTitulo', text: 'Editar ternas' }),
                    el('p', {
                        text: 'Cambiá nombres, votos y ganadores. «Aplicar» muestra los cambios en la página; ' +
                            'después tocá «Guardar» en la barra de abajo para publicarlos.',
                    }),
                    el('button', { type: 'button', class: 'ma-close', 'aria-label': 'Cerrar', onclick: cerrar }, ['×']),
                ]),
                el('div', { class: 'ma-panel-body' }, [
                    el('div', { class: 'ma-campo' }, [
                        el('label', { for: 'maTotalVotos', text: 'Total de votantes' }),
                        total,
                        el('span', {
                            class: 'ma-campo-ayuda',
                            text: 'Se usa para los porcentajes. Con 0, las ternas se muestran como nominaciones (sin resultados).',
                        }),
                    ]),
                    lista,
                    el('button', { type: 'button', class: 'ma-btn ma-agregar-terna', onclick: agregarTerna }, ['+ Agregar terna']),
                ]),
                errorGeneral,
                el('div', { class: 'ma-panel-foot' }, [
                    el('button', { type: 'button', class: 'ma-btn ma-btn-danger', onclick: volverOriginales }, ['Volver a las originales']),
                    el('span', { class: 'ma-espaciador' }),
                    el('button', { type: 'button', class: 'ma-btn', onclick: cerrar }, ['Cancelar']),
                    el('button', { type: 'button', class: 'ma-btn ma-btn-gold', onclick: aplicar }, ['Aplicar cambios']),
                ]),
            ]),
        ]);

        function dibujar(selectorFoco) {
            lista.replaceChildren();
            if (!borrador.categories.length) {
                lista.append(el('div', { class: 'ma-vacio', text: 'Todavía no hay ternas. Agregá la primera con el botón de abajo.' }));
            }
            borrador.categories.forEach((categoria, i) => lista.append(tarjetaTerna(categoria, i)));
            revisarAvisos();

            if (selectorFoco) {
                const objetivo = lista.querySelector(selectorFoco);
                if (objetivo) {
                    objetivo.focus();
                    objetivo.scrollIntoView({ block: 'nearest' });
                }
            }
        }

        function tarjetaTerna(categoria, i) {
            const cantidad = borrador.categories.length;

            const nombre = el('input', {
                class: 'ma-input ma-terna-nombre',
                type: 'text',
                maxlength: '120',
                placeholder: 'Nombre de la terna',
                'aria-label': 'Nombre de la terna ' + (i + 1),
            });
            nombre.value = categoria.name;
            nombre.addEventListener('input', () => { categoria.name = nombre.value; });

            const principal = el('input', { type: 'checkbox' });
            principal.checked = Boolean(categoria.main);
            principal.addEventListener('change', () => {
                if (principal.checked) categoria.main = true;
                else delete categoria.main;
            });

            const filas = el('div', { class: 'ma-cands' });
            if (categoria.candidates.length) {
                filas.append(el('div', { class: 'ma-cand ma-cand-head', 'aria-hidden': 'true' }, [
                    el('span', { text: 'Candidato' }),
                    el('span', { text: 'Votos' }),
                    el('span', { text: 'Estado' }),
                    el('span'),
                ]));
                categoria.candidates.forEach((candidato, j) => filas.append(filaCandidato(categoria, candidato, j)));
            } else {
                filas.append(el('p', { class: 'ma-campo-ayuda', text: 'Sin candidatos todavía.' }));
            }

            const aviso = el('p', { class: 'ma-aviso', hidden: true });
            aviso.dataset.terna = String(i);

            return el('div', { class: 'ma-terna' }, [
                el('div', { class: 'ma-terna-head' }, [
                    el('span', { class: 'ma-terna-num', text: String(i + 1).padStart(2, '0') }),
                    nombre,
                    el('button', {
                        type: 'button', class: 'ma-icon-btn', title: 'Subir', 'aria-label': 'Subir terna',
                        disabled: i === 0, onclick: () => mover(i, -1),
                    }, ['↑']),
                    el('button', {
                        type: 'button', class: 'ma-icon-btn', title: 'Bajar', 'aria-label': 'Bajar terna',
                        disabled: i === cantidad - 1, onclick: () => mover(i, 1),
                    }, ['↓']),
                    el('button', {
                        type: 'button', class: 'ma-icon-btn peligro', title: 'Eliminar terna', 'aria-label': 'Eliminar terna',
                        onclick: () => eliminarTerna(i),
                    }, ['✕']),
                ]),
                el('label', { class: 'ma-check' }, [principal, 'Destacar como premio principal']),
                filas,
                el('button', { type: 'button', class: 'ma-link-btn', onclick: () => agregarCandidato(i) }, ['+ Agregar candidato']),
                aviso,
            ]);
        }

        function filaCandidato(categoria, candidato, j) {
            const nombre = el('input', {
                class: 'ma-input ma-cand-nombre',
                type: 'text',
                maxlength: '200',
                placeholder: 'Nombre del candidato',
                'aria-label': 'Candidato ' + (j + 1),
            });
            nombre.value = candidato.name;
            nombre.addEventListener('input', () => { candidato.name = nombre.value; });

            const votos = el('input', {
                class: 'ma-input ma-cand-votos',
                type: 'number',
                min: '0',
                step: '1',
                inputmode: 'numeric',
                'aria-label': 'Votos de ' + (candidato.name || 'candidato ' + (j + 1)),
            });
            votos.value = candidato.votes;
            votos.addEventListener('input', () => {
                candidato.votes = entero(votos.value);
                revisarAvisos();
            });

            const selector = el('select', { class: 'ma-input ma-cand-estado', 'aria-label': 'Estado' },
                ESTADOS.map(([valor, texto]) => el('option', { value: valor, text: texto })));
            selector.value = estadoDelSelect(candidato);
            selector.addEventListener('change', () => ponerEstado(candidato, selector.value));

            const quitar = el('button', {
                type: 'button',
                class: 'ma-icon-btn peligro ma-cand-quitar',
                title: 'Quitar candidato',
                'aria-label': 'Quitar candidato',
                onclick: () => {
                    categoria.candidates.splice(j, 1);
                    dibujar();
                },
            }, ['✕']);

            return el('div', { class: 'ma-cand' }, [nombre, votos, selector, quitar]);
        }

        function revisarAvisos() {
            borrador.categories.forEach((categoria, i) => {
                const aviso = lista.querySelector('.ma-aviso[data-terna="' + i + '"]');
                if (!aviso) return;
                const suma = categoria.candidates.reduce((acumulado, c) => acumulado + c.votes, 0);
                const excede = borrador.totalVotes > 0 && suma > borrador.totalVotes;
                aviso.hidden = !excede;
                aviso.textContent = excede
                    ? 'Ojo: los votos de esta terna suman ' + suma + ' y el total de votantes es ' + borrador.totalVotes + '.'
                    : '';
            });
        }

        function mover(i, direccion) {
            const [terna] = borrador.categories.splice(i, 1);
            borrador.categories.splice(i + direccion, 0, terna);
            dibujar();
        }

        function eliminarTerna(i) {
            const nombre = borrador.categories[i].name.trim() || 'sin nombre';
            if (!confirm('¿Eliminar la terna «' + nombre + '»?')) return;
            borrador.categories.splice(i, 1);
            dibujar();
        }

        function agregarTerna() {
            borrador.categories.push({ name: '', candidates: [{ name: '', votes: 0 }, { name: '', votes: 0 }] });
            dibujar('.ma-terna:last-child .ma-terna-nombre');
        }

        function agregarCandidato(i) {
            borrador.categories[i].candidates.push({ name: '', votes: 0 });
            dibujar('.ma-terna:nth-child(' + (i + 1) + ') .ma-cand:last-child .ma-cand-nombre');
        }

        function volverOriginales() {
            if (!confirm('¿Reemplazar lo que estás editando por las ternas originales de la página?')) return;
            borrador = clonar(originales);
            total.value = borrador.totalVotes;
            dibujar();
        }

        function mostrarError(mensaje, selectorFoco) {
            errorGeneral.textContent = mensaje;
            errorGeneral.hidden = false;
            const objetivo = selectorFoco && lista.querySelector(selectorFoco);
            if (objetivo) {
                objetivo.focus();
                objetivo.scrollIntoView({ block: 'center' });
            }
        }

        function validar() {
            for (let i = 0; i < borrador.categories.length; i++) {
                const categoria = borrador.categories[i];
                const tarjeta = '.ma-terna:nth-child(' + (i + 1) + ')';
                if (!categoria.name.trim()) {
                    mostrarError('La terna ' + (i + 1) + ' no tiene nombre.', tarjeta + ' .ma-terna-nombre');
                    return false;
                }
                for (let j = 0; j < categoria.candidates.length; j++) {
                    if (!categoria.candidates[j].name.trim()) {
                        mostrarError(
                            'En «' + categoria.name.trim() + '» hay un candidato sin nombre. Escribilo o quitalo con la ✕.',
                            tarjeta + ' .ma-cand:nth-child(' + (j + 2) + ') .ma-cand-nombre'
                        );
                        return false;
                    }
                }
            }
            errorGeneral.hidden = true;
            return true;
        }

        function aplicar() {
            if (!validar()) return;
            borrador.categories.forEach((categoria) => {
                categoria.name = categoria.name.trim();
                categoria.candidates.forEach((candidato) => { candidato.name = candidato.name.trim(); });
            });
            alAplicar(borrador);
            cerrar(true);
            if (window.Sitio) Sitio.toast('Ternas actualizadas. Tocá «Guardar» para publicarlas.', 'ok', 5000);
        }

        function cerrar(sinPreguntar) {
            if (sinPreguntar !== true && JSON.stringify(borrador) !== inicial &&
                !confirm('¿Cerrar sin aplicar los cambios de las ternas?')) {
                return;
            }
            overlay.remove();
            document.documentElement.classList.remove('ma-sin-scroll');
            document.removeEventListener('keydown', alTeclear, true);
            if (focoPrevio && focoPrevio.focus) focoPrevio.focus();
        }

        function alTeclear(evento) {
            const tecla = evento.key || '';
            if (tecla === 'Escape') {
                evento.preventDefault();
                evento.stopPropagation();
                cerrar();
            } else if ((evento.ctrlKey || evento.metaKey) && tecla.toLowerCase() === 's') {
                // Dentro del panel, Ctrl+S aplica (no publica todavía).
                evento.preventDefault();
                evento.stopPropagation();
                aplicar();
            }
        }

        overlay.addEventListener('input', () => { errorGeneral.hidden = true; });
        document.addEventListener('keydown', alTeclear, true);
        document.documentElement.classList.add('ma-sin-scroll');
        document.body.append(overlay);
        dibujar();
        total.focus();
    }

    /* ---------- inicio ---------- */

    function iniciar(opciones) {
        const clave = opciones.clave || 'ternas';
        const originales = normalizarDatos(opciones.datos);
        let actuales = clonar(originales);

        function mostrar(datos) {
            actuales = clonar(datos);
            opciones.render(clonar(datos), ayudantes);
        }

        if (!window.Sitio) {
            mostrar(originales);
            return;
        }

        Sitio.registrarModulo(clave, {
            boton: 'Editar ternas',
            aplicar(valor) {
                let datos = originales;
                if (typeof valor === 'string') {
                    try {
                        datos = normalizarDatos(JSON.parse(valor));
                    } catch (e) {
                        console.warn('Las ternas guardadas no se pudieron leer; se muestran las originales.', e);
                    }
                }
                mostrar(datos);
            },
            abrir() {
                abrirEditor({
                    datos: actuales,
                    originales,
                    alAplicar(nuevos) {
                        const limpios = normalizarDatos(nuevos);
                        mostrar(limpios);
                        const igualAlOriginal = JSON.stringify(limpios) === JSON.stringify(originales);
                        Sitio.marcarCambio(clave, igualAlOriginal ? null : JSON.stringify(limpios));
                    },
                });
            },
        });
    }

    window.Ternas = Object.assign({ iniciar }, ayudantes);
})();
