<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as LaravelTestCase;

abstract class TestCase extends LaravelTestCase
{
    public function createApplication(): Application
    {
        $app = parent::createApplication();
        if ($app['config']->get('database.default') === 'sqlite') {
            $app['config']->set('filesystems.disks.public.root', storage_path('framework/testing/media-catalogue'));
        }
        return $app;
    }
}
