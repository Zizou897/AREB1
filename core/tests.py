"""Vérifications de la mise à jour CV (décembre 2026) : migrations de données, pages et textes visibles."""

import importlib
from html.parser import HTMLParser

from django.apps import apps as global_apps
from django.test import TestCase

from core.models import SiteSettings, Skill
from projects.models import Project
from testimonials.models import Testimonial

FORBIDDEN_VISIBLE = [
    'ctams.online', 'cotisations', '60%', '60 %', 'Client à renseigner',
    '5+', '15+', 'Higgfield', 'azeridwan10',
]
PAGES = ['/', '/en/', '/projects/', '/en/projects/']


class _VisibleText(HTMLParser):
    """Texte affiché d'une page : sans <script>, <style> ni <template>."""

    SKIP = {'script', 'style', 'template'}

    def __init__(self):
        super().__init__()
        self.depth = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.depth += 1

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.depth:
            self.depth -= 1

    def handle_data(self, data):
        if not self.depth:
            self.parts.append(data)


def visible_text(html):
    parser = _VisibleText()
    parser.feed(html)
    return ' '.join(parser.parts)


def _migration(app, name):
    return importlib.import_module(f'{app}.migrations.{name}')


class DataMigrationTests(TestCase):
    def test_projects_follow_the_cv(self):
        web = list(Project.objects.filter(category='web').values_list('title', flat=True))
        self.assertEqual(web, [
            'Vozavi — Collecte d’avis clients',
            'Notre Mariage — Invitations de mariage digitales',
            'CTAMS — Centre technique automobile',
            'GIAS — Gestion de flotte automobile',
            'Une Côte d’Ivoire Volontaire',
            'LouhSira — Plateforme immobilière',
            'La Communauté Yoruba Francophone',
        ])
        self.assertFalse(Project.objects.filter(title__startswith='MonApplideGestion').exists())
        self.assertFalse(Project.objects.filter(live_url__icontains='ctams.online').exists())
        gias = Project.objects.get(live_url__icontains='monapplidegestion.online')
        self.assertEqual(gias.status, Project.STATUS_IN_PROGRESS)
        self.assertEqual(Project.objects.filter(status=Project.STATUS_IN_PROGRESS).count(), 1)

    def test_rerunning_data_migrations_creates_no_duplicates(self):
        before = (Project.objects.count(), Skill.objects.count(), Testimonial.objects.count())
        for _ in range(2):
            _migration('projects', '0006_update_projects_from_cv').update_projects(global_apps, None)
            _migration('core', '0004_cv_skills_and_email').apply(global_apps, None)
            _migration('core', '0005_ai_tools_skills').add_ai_tools(global_apps, None)
            _migration('testimonials', '0003_remove_placeholder_testimonials').remove_placeholders(global_apps, None)
        after = (Project.objects.count(), Skill.objects.count(), Testimonial.objects.count())
        self.assertEqual(before, after)
        titles = list(Project.objects.values_list('title', flat=True))
        self.assertEqual(len(titles), len(set(titles)))

    def test_skills_settings_and_testimonials(self):
        families = set(Skill.objects.filter(category='dev').values_list('detail', flat=True))
        self.assertEqual(families, {'Back-end', 'Front-end', 'Base de données', 'DevOps', 'IA'})
        self.assertFalse(Skill.objects.filter(name='Higgfield').exists())
        ai = list(Skill.objects.filter(category='dev', detail='IA').values_list('name', flat=True))
        self.assertEqual(ai, ['Claude Code', 'Codex', 'Google Antigravity'])
        self.assertEqual(SiteSettings.load().email, 'areb.dev10@gmail.com')
        self.assertFalse(Testimonial.objects.filter(author_name='Client à renseigner').exists())


class PageTests(TestCase):
    def test_pages_render(self):
        for url in PAGES:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_every_project_modal_renders(self):
        for project in Project.objects.all():
            with self.subTest(project=project.title):
                response = self.client.get(f'/projects/{project.pk}/')
                self.assertEqual(response.status_code, 200)

    def test_forbidden_text_is_absent(self):
        urls = PAGES + [f'/projects/{p.pk}/' for p in Project.objects.all()]
        for url in urls:
            html = self.client.get(url).content.decode()
            self.assertNotIn('ctams.online', html, url)
            text = visible_text(html)
            for needle in FORBIDDEN_VISIBLE:
                with self.subTest(url=url, needle=needle):
                    self.assertNotIn(needle, text)

    def test_journey_section_and_nav(self):
        fr = self.client.get('/').content.decode()
        self.assertIn('id="parcours"', fr)
        self.assertIn('#parcours">Parcours</a>', fr)
        self.assertIn('Cosit, Mali', fr)
        en = self.client.get('/en/').content.decode()
        self.assertIn('#parcours">Experience</a>', en)
        # Formation et Autres réalisations ont été retirées à la demande d'Azeez.
        self.assertNotIn('Lycée Moderne', fr)
        self.assertNotIn('Autres réalisations', fr)
        self.assertNotIn('Autres réalisations', self.client.get('/projects/').content.decode())

    def test_testimonials_hidden_when_empty(self):
        Testimonial.objects.all().delete()
        html = self.client.get('/').content.decode()
        self.assertNotIn('id="temoignages"', html)

    def test_in_progress_badge(self):
        html = self.client.get('/projects/').content.decode()
        self.assertEqual(html.count('class="prj-status"'), 1)
        gias = Project.objects.get(status=Project.STATUS_IN_PROGRESS)
        modal = self.client.get(f'/projects/{gias.pk}/').content.decode()
        self.assertIn('En cours', modal)
