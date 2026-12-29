"""Aligne les projets sur le CV (décembre 2026).

- Projets web : retrouvés par un fragment de `live_url`, mis à jour, ou créés s'ils manquent.
- Vidéos IA : retrouvées par leur titre exact ; fichiers vidéo et miniatures conservés.
- Supprime les exemples fictifs des anciennes migrations.

Les miniatures web viennent de static/img/projects/<slug>_desktop.webp (capture_screenshots.py),
copiées vers MEDIA_ROOT/projects/ comme dans 0002_seed_projects. Si une capture manque,
la miniature existante est gardée.

Relancer cette migration (ou sa fonction) ne crée aucun doublon.
"""

import shutil
from pathlib import Path

from django.conf import settings
from django.db import migrations

WEB_PROJECTS = [
    {
        'match': 'vozavi.online', 'slug': 'vozavi',
        'title': "Vozavi — Collecte d’avis clients",
        'sector': 'Ma plateforme · SaaS',
        'description': "Ma plateforme de collecte d’avis clients : formulaires personnalisés, QR code, partage WhatsApp et tableau de bord. Pensée pour les restaurants, commerces, écoles et événements.",
        'problem': "Permettre à un commerce, une école ou un organisateur de recueillir facilement l’avis de ses clients, sans installer d’outil.",
        'solution': "Création de formulaires à ses couleurs, avec cinq types de questions et des modèles prêts à l’emploi. Partage par lien unique, QR code à imprimer ou WhatsApp. Les réponses arrivent en temps réel dans un tableau de bord.",
        'result': "Plateforme en ligne et gratuite sur vozavi.online.",
        'stack': ['Django', 'HTMX', 'Alpine.js', 'Tailwind CSS', 'PostgreSQL'],
        'live_url': 'https://vozavi.online', 'status': 'online', 'featured': True, 'order': 1,
    },
    {
        'match': 'notremariage.fun', 'slug': 'notremariage',
        'title': "Notre Mariage — Invitations de mariage digitales",
        'sector': 'Ma plateforme · Événementiel',
        'description': "Ma plateforme d’invitations de mariage digitales : lien unique, confirmation de présence suivie en temps réel et QR code d’accès.",
        'problem': "Aider les mariés à envoyer leurs invitations, à suivre les réponses et à contrôler les entrées le jour J.",
        'solution': "Cinq modèles d’invitation, un lien unique à partager sur WhatsApp, une confirmation de présence en un clic, un tableau de bord pour les mariés, l’export de la liste des invités et un contrôle d’accès par QR code.",
        'result': "Plateforme en ligne sur notremariage.fun.",
        # Lu dans le dépôt `mariages` : Django, JS natif + GSAP, SQLite.
        'stack': ['Django', 'JavaScript', 'GSAP', 'SQLite'],
        'live_url': 'https://notremariage.fun', 'status': 'online', 'featured': True, 'order': 2,
    },
    {
        'match': 'ctams.net', 'slug': 'ctams',
        'title': "CTAMS — Centre technique automobile",
        'sector': 'Automobile',
        'description': "Site vitrine et application d’atelier pour un centre technique automobile d’Abidjan.",
        'problem': "Être trouvé en ligne, recevoir les demandes de devis et suivre au même endroit les clients, les véhicules et les passages à l’atelier.",
        'solution': "Un site vitrine avec demande de devis en ligne et référencement SEO, puis une application d’atelier : clients, véhicules, suivi des passages, devis et factures, tableaux de bord et accès par rôle.",
        'result': "Site en ligne sur ctams.net. L’application est réservée à l’équipe du centre.",
        'stack': ['Django', 'Tailwind CSS', 'PostgreSQL', 'JavaScript'],
        'live_url': 'https://ctams.net', 'status': 'online', 'featured': True, 'order': 3,
    },
    {
        'match': 'monapplidegestion.online', 'slug': 'gias',
        'title': "GIAS — Gestion de flotte automobile",
        'sector': 'Automobile',
        'description': "Back-office de gestion de flotte : véhicules, contrats de location, maintenance, personnel et accès sécurisés.",
        'problem': "Réunir dans un seul espace les véhicules, les contrats, les conducteurs et les accès.",
        'solution': "Une application interne organisée en quatre modules : véhicules, location, maintenance et personnel, avec connexion sécurisée.",
        'result': "Projet en cours.",
        # Lu dans le dépôt `automobileProjet` : Django, MySQL, Tailwind CSS, Chart.js.
        'stack': ['Django', 'MySQL', 'Tailwind CSS', 'Chart.js'],
        'live_url': 'https://monapplidegestion.online/auth/login/', 'status': 'in_progress', 'featured': False, 'order': 4,
    },
    {
        'match': 'uciv.org', 'slug': 'uciv',
        'title': "Une Côte d’Ivoire Volontaire",
        'sector': 'Association',
        'description': "Site de l’association Une Côte d’Ivoire Volontaire : programmes, formulaires d’engagement, actualités et newsletter.",
        'problem': "Donner à l’association un site officiel avant le lancement de son réseau UCIV Leadership.",
        'solution': "Un site réalisé en équipe : pages des programmes, formulaires d’engagement, de partenariat et de contact, actualités, ressources, newsletter et protection des formulaires contre les robots.",
        'result': "Site en ligne sur uciv.org.",
        'stack': ['Django', 'JavaScript', 'MySQL'],
        'live_url': 'https://uciv.org', 'status': 'online', 'featured': False, 'order': 5,
    },
    {
        'match': 'louhsira.com', 'slug': 'louhsira',
        'title': "LouhSira — Plateforme immobilière",
        'sector': 'Immobilier',
        'description': "Plateforme d’annonces immobilières à Ouagadougou (Burkina Faso) : filtres par quartier, type de bien et budget, alertes et contact WhatsApp.",
        'problem': "Mettre en relation directe locataires, acheteurs, propriétaires et agences, avec des annonces vérifiées et des prix affichés.",
        'solution': "Un site public avec recherche et alertes WhatsApp, un espace agence (biens, locataires, loyers, quittances) et un back-office séparé où chaque annonce est contrôlée avant publication.",
        'result': "Plateforme en ligne sur louhsira.com.",
        'stack': ['Django', 'MySQL', 'JavaScript', 'Leaflet'],
        'live_url': 'https://www.louhsira.com', 'status': 'online', 'featured': True, 'order': 6,
    },
    {
        'match': 'yoruba.azeezridwan.tech', 'slug': 'lcyf',
        'title': "La Communauté Yoruba Francophone",
        'sector': 'Association',
        'description': "Design et développement complet du site d’une association culturelle d’Abidjan : adhésion en ligne, événements, galerie et culture.",
        'problem': "Donner à l’association un site à elle, en plus de sa page Facebook.",
        'solution': "Un site qui présente le Yoruba Day, les soirées cinéma, l’émission SORO SOKE, la galerie et la culture yoruba, avec un formulaire d’adhésion.",
        'result': "Site en ligne sur yoruba.azeezridwan.tech.",
        # Lu dans le dépôt `yoruba` : Django, JS natif + GSAP, SQLite.
        'stack': ['Django', 'JavaScript', 'GSAP', 'SQLite'],
        'live_url': 'https://yoruba.azeezridwan.tech', 'status': 'online', 'featured': False, 'order': 7,
    },
]

VIDEO_PROJECTS = [
    {
        'title': "Mon Répétiteur Chez Moi",
        'sector': 'Éducation',
        'description': "Spot publicitaire réalisé avec l’IA pour un service de soutien scolaire à domicile à Abidjan. Il met en scène l’inquiétude d’un parent pour son enfant.",
        'result': "Un spot complet et une version courte pour les réseaux sociaux.",
        'featured': True, 'order': 8,
    },
    {
        'title': "Mon Répétiteur Chez Moi — Format Court",
        'sector': 'Éducation',
        'description': "Version courte du spot, au format vertical, pour Shorts et Reels.",
        'result': "Une déclinaison courte du spot principal.",
        'featured': False, 'order': 9,
    },
    {
        'title': "Elite Coaching Abidjan — Spot Fitness",
        'sector': 'Fitness',
        'description': "Spot publicitaire vertical réalisé avec l’IA pour Elite Coaching Abidjan, pensé pour Shorts et Reels.",
        'result': "Un spot vertical prêt à diffuser sur les réseaux sociaux.",
        'stack': [],
        'featured': False, 'order': 10,
    },
]


def _thumbnail_for(slug):
    """Copie la capture vers MEDIA_ROOT et renvoie le chemin relatif, ou '' si elle manque."""
    name = f'{slug}_desktop.webp'
    src = Path(settings.BASE_DIR) / 'static' / 'img' / 'projects' / name
    if not src.exists():
        return ''
    media_dir = Path(settings.MEDIA_ROOT) / 'projects'
    media_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, media_dir / name)
    return f'projects/{name}'


def update_projects(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')

    # 1. Exemples fictifs des anciennes migrations.
    keep_videos = [v['title'] for v in VIDEO_PROJECTS]
    Project.objects.filter(category='video').exclude(title__in=keep_videos).delete()
    Project.objects.filter(title__startswith='MonApplideGestion').delete()

    # 2. Projets web.
    for entry in WEB_PROJECTS:
        data = {k: v for k, v in entry.items() if k not in ('match', 'slug')}
        data['category'] = 'web'
        thumbnail = _thumbnail_for(entry['slug'])
        if thumbnail:
            data['thumbnail'] = thumbnail

        matches = list(Project.objects.filter(live_url__icontains=entry['match']).order_by('pk'))
        if matches:
            project, duplicates = matches[0], matches[1:]
            for extra in duplicates:
                extra.delete()
            for field, value in data.items():
                setattr(project, field, value)
            project.save()
        else:
            data.setdefault('thumbnail', '')
            Project.objects.create(**data)

    # 3. Vidéos IA : on ne touche qu'aux champs listés.
    for entry in VIDEO_PROJECTS:
        data = {k: v for k, v in entry.items() if k != 'title'}
        Project.objects.filter(category='video', title=entry['title']).update(**data)


class Migration(migrations.Migration):
    dependencies = [('projects', '0005_project_status')]
    operations = [migrations.RunPython(update_projects, migrations.RunPython.noop)]
