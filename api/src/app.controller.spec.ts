import { AppController } from './app.controller.js';

describe('AppController', () => {
  const controller = new AppController();

  it('reports the API is alive', () => {
    expect(controller.root()).toEqual({
      name: 'Character Forge API',
      status: 'ok',
    });
  });

  it('answers the health check used by the hosting platform', () => {
    expect(controller.health()).toEqual({ status: 'ok' });
  });
});
